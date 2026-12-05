import re
from .language import RULES

TERMS = re.compile(r'करार|अनुबंध|समझौत|अट|अटी|शर्त|कलम|धारा|जोखीम|जोखिम|दायित्व|देयता|जबाबदारी|भुगतान|देयक|स्वाक्षरी|हस्ताक्षर|सही|शिफारस|सुझाव|समाप्त|सूचना|नोटिस|नूतनीकरण|नवीनीकरण|वाटाघाट|बातचीत|भाड|किराय|बदल|स्पष्ट|अर्थ|काय|क्या')
OFF = re.compile(r'हवामान|मौसम|पाककृती|रेसिपी|क्रिकेट|चित्रपट|फिल्म|चुटकुल|विनोद|कोडिंग')
REFUSAL = {'en':'I can only help with this uploaded contract, its clauses, legal terms, risks, and negotiation suggestions.', 'mr':'मी फक्त या करारातील अटी, कायदेशीर संज्ञा, जोखीम आणि वाटाघाटींबाबत मदत करू शकतो.', 'hi':'मैं केवल इस अनुबंध की शर्तों, कानूनी शब्दों, जोखिमों और बातचीत के सुझावों में मदद कर सकता हूँ।'}

def demo_answer(analysis, question, lang, risks, clauses):
    from ..models import ChatResponse
    labels = {'en':('Overall risk','Recommendation','Original clause','Demo mode: limited keyword review. Consult a qualified lawyer.','No matching risk was identified.'), 'mr':('एकूण जोखीम','शिफारस','मूळ अट','प्रात्यक्षिक मोड: मर्यादित शब्दाधारित तपासणी. पात्र वकिलांचा सल्ला घ्या.','संबंधित जोखीम आढळली नाही.'), 'hi':('कुल जोखिम','सुझाव','मूल शर्त','डेमो मोड: सीमित शब्द-आधारित समीक्षा। योग्य वकील की सलाह लें।','संबंधित जोखिम नहीं मिला।')}[lang]
    level = {'en':{'high':'High','medium':'Medium','low':'Low'},'mr':{'high':'उच्च','medium':'मध्यम','low':'कमी'},'hi':{'high':'उच्च','medium':'मध्यम','low':'कम'}}[lang]
    lines = [f'{labels[0]}: {level[analysis.overall_risk_level]} ({analysis.overall_risk_score}/100)']
    for r in risks[:3]:
        title, explanation, recommendation = r.title,r.explanation,r.recommendation
        if lang != analysis.output_language:
            rule = next((x for x in RULES if r.title in x[2:5] or any(k in r.clause_text for k in x[0])),None)
            if rule and lang != 'en':
                i = 0 if lang=='mr' else 1
                title,explanation,recommendation = rule[3+i],rule[5+i],rule[7+i]
            else:
                # Do not pretend to translate arbitrary stored findings offline.
                explanation = recommendation = {'en':'Reanalyze in English for localized findings.','mr':'स्थानिक भाषेतील निष्कर्षांसाठी मराठीत पुन्हा विश्लेषण करा.','hi':'स्थानीय भाषा में निष्कर्ष के लिए हिंदी में फिर विश्लेषण करें।'}[lang]
        lines.append(f'{title} ({r.risk_score}/100)\n{explanation}\n{labels[1]}: {recommendation}\n{labels[2]}: {r.clause_text[:500]}')
    if not risks: lines.append(labels[4])
    lines.append(labels[3])
    return ChatResponse(answer='\n\n'.join(lines),sources=[r.title for r in risks[:3]])
