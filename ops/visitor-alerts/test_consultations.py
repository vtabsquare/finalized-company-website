import datetime as dt
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import receipts
from reports import Store

class ConsultationFeed(unittest.TestCase):
    def test_private_bridge(self):
        now=1800000000
        stamp=dt.datetime.fromtimestamp(now,dt.timezone.utc).isoformat()
        with tempfile.TemporaryDirectory() as folder:
            base=Path(folder)
            with patch.multiple(receipts,LOG=base/'old',SIGNALS=base/'new',BOOKINGS=base/'bookings'):
                receipts.LOG.write_text(stamp+'|enquiry_received|ignored\n')
                receipts.SIGNALS.write_text(''.join(stamp+'|'+e+'|person@example.org\n' for e in
                    ('consult_hot','consult_hot','consult_warm','consult_cold','enquiry_received','unknown')))
                feed=receipts.snapshot(now)
                self.assertTrue(feed['available'])
                self.assertNotIn('@',json.dumps(feed))
                self.assertEqual(feed['events'],[[now,'consult_cold',1],[now,'consult_hot',2],
                    [now,'consult_warm',1],[now,'enquiry',1]])
                db=Store(':memory:',now)
                self.addCleanup(db.db.close)
                for event in feed['events']*2:
                    db.receipt(*event)
                messages=[x[0] for x in db.db.execute('SELECT text FROM queue')]
                self.assertEqual(len(messages),4)
                self.assertIn('Hot priority',messages[1])
                self.assertIn('Count: 2',messages[1])
                self.assertNotIn('@',''.join(messages))
                self.assertEqual(receipts.snapshot(now+90000)['events'],[])
