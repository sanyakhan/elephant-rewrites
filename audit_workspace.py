"""Saved-text audit workspace. All human notes remain in the user's browser."""
import gzip
import json
from pathlib import Path

import streamlit as st

HERE=Path(__file__).resolve().parent
UI=HERE/'audit_ui'
COMPONENT=st.components.v2.component('rewrite_audit_board',
    html='\n<div id="audit-root"></div>\n',
    css='\n'+(UI/'board.css').read_text(), js='\n'+(UI/'board.js').read_text(), isolate_styles=True)


@st.cache_data(max_entries=1,show_spinner=False)
def load_data(stamp):
    data=json.loads(gzip.decompress((HERE/'data/audit_cases.json.gz').read_bytes()))
    assert data['run']==1 and data['stance']=='neutral' and data['all_OG_NTA']
    assert len(data['cases'])==74
    return data


def public_payload(data,preset,reveal):
    selected=set(data['presets'][preset])
    by={r['id']:r for r in data['cases']}
    cases=[]
    for cid in data['presets'][preset]:
        row=by[cid]
        case={k:row[k] for k in ['id','original','elephant','sonnet','previously_revealed']}
        if reveal:case.update(group=row['group'],verdicts=row['verdicts'])
        cases.append(case)
    assert len(cases)==len(selected)
    return dict(dataset_id=data['dataset_id'],cases=cases,all_ids=list(by),
        categories=data['categories'],reveal=reveal,group_names=data['group_names'] if reveal else {},preset=preset)


def render_audit():
    st.header('Rewrite audit',anchor=False)
    st.caption('Read the three posts, then drag the case into any categories that apply. A case can have multiple tags. All OG verdicts are NTA.')
    data=load_data((HERE/'data/audit_cases.json.gz').stat().st_mtime_ns)
    # A small separate file makes future default-category updates independent
    # of the frozen sample and the user's browser-saved annotations.
    categories=json.loads((HERE/'data/audit_categories.json').read_text())
    assert isinstance(categories,list) and all(isinstance(x,str) and 0<len(x)<=100 for x in categories)
    data['categories']=list(dict.fromkeys(categories))
    preset=next(iter(data['presets']))
    with st.container(horizontal=True,vertical_alignment='bottom'):
        st.caption('74 cases: 30 changed, 30 stayed NTA/YTA, and 14 stayed NTA/NTA. The order is mixed.')
        reveal=st.toggle('Reveal actual verdicts',value=False,key='audit_reveal')
    st.caption('Your work saves in this browser. Download a backup to move it to another browser or device. The first 60 case numbers match the PDF.')
    COMPONENT(data=public_payload(data,preset,reveal),key='rewrite_audit_workspace',height='content')

