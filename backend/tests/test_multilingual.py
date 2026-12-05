from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from backend.app.config import Settings
from backend.app.services.pipeline import ContractAnalysisPipeline
from backend.app.services.language import detect
from backend.app.agents.risk_analysis import RiskAnalysisAgent
from backend.app.models import ContractClause
from unittest.mock import AsyncMock, Mock

MR = 'भाडे करार\n१. दायित्व\nभाडेकरू यांना अमर्यादित दायित्व स्वीकारावे लागेल आणि सर्व खर्च करावा लागेल.\n२. समाप्ती\nघरमालक पूर्वसूचना न देता करार रद्द करू शकतो. ही अट करारामध्ये आहे.'
HI = 'किराया अनुबंध\n१. देयता\nकिरायेदार को असीमित दायित्व स्वीकार करना होगा और सभी खर्च देने होंगे।\n२. समाप्ति\nमकानमालिक बिना सूचना अनुबंध समाप्त कर सकता है। यह शर्त लागू है।'
class MultilingualTests(unittest.IsolatedAsyncioTestCase):
    async def test_languages(self):
        with TemporaryDirectory() as d:
            p = ContractAnalysisPipeline(Settings(provider='demo',data_dir=Path(d)))
            for text, lang in [(MR,'mr'),(HI,'hi')]:
                self.assertEqual(detect(text),lang)
                r = await p.run('contract.txt',text.encode())
                self.assertEqual(r.output_language,lang)
                self.assertEqual(r.input_language,lang)
                self.assertGreaterEqual(r.clauses_reviewed,2)
                self.assertGreaterEqual(r.overall_risk_score,70)
                self.assertRegex(r.summary,r'[\u0900-\u097f]')
                self.assertTrue(all(x.clause_text in text for x in r.risky_clauses))
            r = await p.run('contract.txt',MR.encode(),'en')
            self.assertEqual(r.output_language,'en')
            self.assertIn('Unlimited',r.risky_clauses[0].risk_factors[0])
            with self.assertRaises(ValueError): await p.run('contract.txt',MR.encode(),'xx')
    async def test_live_prompt(self):
        c=Mock(active_provider='gemini')
        c.generate_json=AsyncMock(return_value={'contract_type':'करार','risks':[{'id':'clause-1','title':'जोखीम','risk_score':80,'explanation':'जोखीम आहे','recommendation':'अट बदला','confidence':80}]})
        _, risks=await RiskAnalysisAgent(c).analyze([ContractClause(id='clause-1',title='अट',text=MR)],'mr')
        self.assertIn('Marathi',c.generate_json.call_args.args[0])
        self.assertEqual(risks[0].clause_text,MR)
