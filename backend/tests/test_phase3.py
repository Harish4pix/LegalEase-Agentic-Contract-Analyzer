import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import Mock, AsyncMock
import fitz
from backend.app.config import Settings
from backend.app.services.pipeline import ContractAnalysisPipeline
from backend.app.services.pdf_report import build_pdf_report
from backend.app.agents.chat_assistant import ContractChatAgent
from test_multilingual import MR, HI

class Phase3Tests(unittest.IsolatedAsyncioTestCase):
    async def test_chat_pdf(self):
        with TemporaryDirectory() as d:
            p=ContractAnalysisPipeline(Settings(provider='demo',data_dir=Path(d)))
            for text,lang,question in [(MR,'mr','करारातील जोखीम काय आहे?'),(HI,'hi','अनुबंध में जोखिम क्या है?')]:
                r=await p.run('contract.txt',text.encode(),lang)
                agent=ContractChatAgent(Mock(active_provider='demo'))
                a=await agent.answer(r,question,lang)
                self.assertFalse(a.refused); self.assertIn(str(r.overall_risk_score),a.answer)
                self.assertTrue((await agent.answer(r,'क्रिकेट',lang)).refused)
                self.assertIn('Overall risk',(await agent.answer(r,question,'en')).answer)
                pdf=build_pdf_report(r)
                with fitz.open(stream=pdf,filetype='pdf') as doc:
                    self.assertGreater(len(doc),0)
                    self.assertIn('88', ''.join(page.get_text() for page in doc))
            c=Mock(active_provider='gemini',generate_text=AsyncMock(return_value='उत्तर'))
            await ContractChatAgent(c).answer(r,'What are the risks?','mr')
            self.assertIn('Answer in Marathi',c.generate_text.call_args.args[0])
