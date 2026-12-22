"""Local, memory-mapped DB-IP City Lite lookup. No visitor address leaves the host."""
import datetime as dt
import gzip
import ipaddress
import os
from pathlib import Path
import re
import time
import urllib.request

CREDIT = 'Approx. location · DB-IP City Lite · https://db-ip.com'
MARKETS = {'IE':'Ireland','GB':'United Kingdom','AT':'Austria','SG':'Singapore',
           'NZ':'New Zealand','US':'USA','BW':'Botswana','JM':'Jamaica','ZA':'South Africa'}

def clean(value):
    if not isinstance(value, str):
        return ''
    return ''.join(c for c in value if c.isalpha() or c in " -.'’")[:60].strip()

def open_reader(path):
    import maxminddb
    return maxminddb.open_database(str(path))

def lookup(reader, address):
    try:
        ip = ipaddress.ip_address(address)
        ip = getattr(ip, 'ipv4_mapped', None) or ip
        if not reader or not ip.is_global or ip.is_multicast:
            return '??', 'Location unavailable'
        hit = reader.get(str(ip)) or {}
        country = hit.get('country') or {}
        code = country.get('iso_code','')
        if not re.fullmatch('[A-Z]{2}', code) or code in ('ZZ','XX'):
            return '??', 'Location unavailable'
        label = MARKETS.get(code) or clean(country.get('names',{}).get('en')) or code
        city = clean(hit.get('city',{}).get('names',{}).get('en'))
        return code, ', '.join(filter(None,[city,label]))
    except Exception:
        return '??', 'Location unavailable'

def download(path, month):
    # DB-IP City Lite, CC BY 4.0. Fetch a single public snapshot, never per-IP.
    url = f'https://download.db-ip.com/free/dbip-city-lite-{month}.mmdb.gz'
    tmp = path.with_suffix('.part')
    try:
        with urllib.request.urlopen(url, timeout=45) as stream:
            if not stream.geturl().startswith('https://download.db-ip.com/'):
                raise ValueError('unexpected dataset host')
            with gzip.GzipFile(fileobj=stream) as src, tmp.open('wb') as out:
                while chunk := src.read(256*1024):
                    if out.tell()+len(chunk)>512*1024*1024:
                        raise ValueError('oversized dataset')
                    out.write(chunk)
        with open_reader(tmp) as reader:
            if not any(lookup(reader, ip)[0]!='??' for ip in ['8.8.8.8','1.1.1.1','9.9.9.9']):
                raise ValueError('invalid country data')
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)

def refresh(folder):
    today=dt.datetime.now(dt.timezone.utc).date().replace(day=1)
    for release in [today,today-dt.timedelta(days=1)]:
        month=release.strftime('%Y-%m')
        path=folder/('city-'+month+'.mmdb')
        try:
            if not path.exists():
                download(path,month)
            with open_reader(path):
                pass
            for old in folder.glob('city-????-??.mmdb'):
                if old.name<path.name:
                    old.unlink(missing_ok=True)
            return path
        except Exception:
            if path.exists():
                path.unlink(missing_ok=True)
    raise RuntimeError('City data unavailable')

class Location:
    def __init__(self, folder):
        self.folder=folder
        self.active=None
        self.reader=None
        self.next_check=0
    def check(self):
        if time.monotonic()<self.next_check:
            return
        self.next_check=time.monotonic()+30
        for path in sorted(self.folder.glob('city-????-??.mmdb'), reverse=True):
            if path==self.active:
                return
            try:
                new=open_reader(path)
            except Exception:
                continue
            if self.reader:
                self.reader.close()
            self.reader,self.active=new,path
            return
    def __call__(self,ip):
        self.check()
        return lookup(self.reader,ip)
