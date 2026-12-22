"""Local DB-IP City Lite. Only public dataset requests leave the server."""
import datetime as dt
import gzip
import hashlib
import ipaddress
import os
from pathlib import Path
import re
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request

CREDIT = 'Approx. location · DB-IP City Lite · https://db-ip.com'
MARKETS = {'IE':'Ireland','GB':'United Kingdom','AT':'Austria','SG':'Singapore',
           'NZ':'New Zealand','US':'USA','BW':'Botswana','JM':'Jamaica','ZA':'South Africa'}
RELEASES='https://github.com/sapics/ip-location-db/releases/download/'
HOSTS=('download.db-ip.com','db-ip.com','github.com','release-assets.githubusercontent.com',
       'objects.githubusercontent.com','github-releases.githubusercontent.com')
PROBES={4:('8.8.8.8','1.1.1.1','9.9.9.9','208.67.222.222'),
        6:('2001:4860:4860::8888','2606:4700:4700::1111','2620:fe::fe','2a00:1450:4001:81b::200e')}

class InvalidData(Exception):
    pass

def reason(error):
    # Never log request URLs, headers, signed links or raw exception messages.
    if isinstance(error,urllib.error.HTTPError):
        return f'HTTP {error.code}'
    if isinstance(error,urllib.error.URLError):
        error=error.reason
    if isinstance(error,ssl.SSLError):
        return 'TLS validation or connection error'
    if isinstance(error,InvalidData):
        return str(error)
    if isinstance(error,OSError) and error.errno:
        return f'{type(error).__name__} errno={error.errno}'
    return type(error).__name__

def clean(value):
    if not isinstance(value, str):
        return ''
    return ''.join(c for c in value if c.isalpha() or c in " -.'’")[:60].strip()

def open_reader(path):
    import maxminddb
    return maxminddb.open_database(str(path))

def decode(hit):
    hit=hit or {}
    country=hit.get('country') or {}
    if not isinstance(country,dict):
        country={}
    code=country.get('iso_code') or hit.get('country_code') or ''
    if not isinstance(code,str) or not re.fullmatch('[A-Z]{2}',code) or code in ('ZZ','XX'):
        return '??','Location unavailable'
    label=MARKETS.get(code) or clean((country.get('names') or {}).get('en')) or code
    city=hit.get('city') or hit.get('city_name')
    if isinstance(city,dict):
        city=(city.get('names') or {}).get('en')
    return code,', '.join(filter(None,[clean(city),label]))

def lookup(reader,address):
    try:
        ip=ipaddress.ip_address(address)
        ip=getattr(ip,'ipv4_mapped',None) or ip
        if reader is None or not ip.is_global or ip.is_multicast:
            return '??','Location unavailable'
        return decode(reader.get(str(ip)))
    except Exception:
        return '??','Location unavailable'

def validate(reader,version):
    for address in PROBES[version]:
        code,_=decode(reader.get(address))
        if code!='??':
            return code
    raise InvalidData(f'IPv{version} lookup failed')

def fetch(url):
    req=urllib.request.Request(url,headers={'User-Agent':'VTAB-Square-Geo-Refresh/2.1 (+https://www.vtabsquare.com/)',
                                            'Accept-Encoding':'identity'})
    stream=urllib.request.urlopen(req,timeout=45)
    final=urllib.parse.urlsplit(stream.geturl())
    if final.scheme!='https' or final.hostname not in HOSTS:
        stream.close()
        raise InvalidData('unexpected database host')
    return stream

def save(src,path,version,checksum=None):
    tmp=path.with_suffix('.part')
    digest=hashlib.sha256()
    try:
        with tmp.open('wb') as out:
            while chunk:=src.read(256*1024):
                if out.tell()+len(chunk)>512*1024*1024:
                    raise InvalidData('oversized dataset')
                digest.update(chunk)
                out.write(chunk)
        if checksum and digest.hexdigest()!=checksum:
            raise InvalidData('checksum mismatch')
        with open_reader(tmp) as reader:
            validate(reader,version)
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)

def download(path,month):
    url=f'https://download.db-ip.com/free/dbip-city-lite-{month}.mmdb.gz'
    with fetch(url) as stream, gzip.GzipFile(fileobj=stream) as src:
        save(src,path,4)

def mirror(path,version):
    # sapics publishes the CC BY 4.0 DB-IP Lite data converted to two MMDBs.
    asset=f'dbip-city-ipv{version}.mmdb'
    with fetch(RELEASES+'checksum/'+asset+'.sha256') as stream:
        matches=re.findall(rb'(?<![a-fA-F0-9])[a-fA-F0-9]{64}(?![a-fA-F0-9])',stream.read(2048))
    if len(matches)!=1:
        raise InvalidData('invalid published checksum')
    with fetch(RELEASES+'latest/'+asset) as stream:
        save(stream,path,version,matches[0].decode().lower())

def usable(path,version):
    if not path.is_file():
        return False
    try:
        with open_reader(path) as reader:
            validate(reader,version)
        return True
    except Exception as exc:
        print('Geo cache '+path.name+': '+reason(exc),flush=True)
        return False

def dates():
    today=dt.datetime.now(dt.timezone.utc).date().replace(day=1)
    return [d.strftime('%Y-%m') for d in (today,today-dt.timedelta(days=1))]

def candidates(folder,version):
    pat='city-????-??.mmdb'
    alt=f'city-????-??-v{version}.mmdb'
    paths=list(folder.glob(pat))+list(folder.glob(alt))
    return sorted(paths,key=lambda p:(p.name[5:12],len(p.name)==17),reverse=True)

def refresh(folder):
    current,previous=dates()
    for month in (current,previous):
        path=folder/f'city-{month}.mmdb'
        if usable(path,4):
            break
        if month==current and all(usable(folder/f'city-{current}-v{v}.mmdb',v) for v in (4,6)):
            break
        try:
            print('Geo download: DB-IP '+month,flush=True)
            download(path,month)
            break
        except Exception as exc:
            print('Geo DB-IP '+month+': '+reason(exc),flush=True)
    else:
        for version in (4,6):
            path=folder/f'city-{current}-v{version}.mmdb'
            if usable(path,version):
                continue
            try:
                print(f'Geo download: DB-IP via sapics IPv{version}',flush=True)
                mirror(path,version)
            except Exception as exc:
                print(f'Geo sapics IPv{version}: '+reason(exc),flush=True)
    selected={}
    for version in (4,6):
        for p in candidates(folder,version):
            if usable(p,version):
                selected[version]=p
                break
    if not selected:
        raise InvalidData('no validated local database')
    if len(selected)==2:
        for version in (4,6):
            for old in candidates(folder,version):
                if old.name[5:12]<previous and old not in selected.values():
                    try:
                        old.unlink(missing_ok=True)
                    except OSError:
                        pass
    return selected

class Location:
    def __init__(self,folder):
        self.folder=folder
        self.readers={}
        self.next_check=0
    def check(self):
        if time.monotonic()<self.next_check:
            return
        self.next_check=time.monotonic()+10
        for version in (4,6):
            for path in candidates(self.folder,version):
                try:
                    key=(path,path.stat().st_ino)
                    old=self.readers.get(version)
                    if old and old[0]==key:
                        break
                    new=open_reader(path)
                    try:
                        validate(new,version)
                    except Exception:
                        new.close()
                        raise
                except Exception:
                    continue
                self.readers[version]=(key,new)
                if old:
                    old[1].close()
                break
    def __call__(self,ip):
        self.check()
        addr=ipaddress.ip_address(ip)
        addr=getattr(addr,'ipv4_mapped',None) or addr
        return lookup(self.readers.get(addr.version,(None,None))[1],addr)
