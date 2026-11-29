"""Standalone entry point for the drag-and-drop human review workspace."""
import streamlit as st
from audit_workspace import render_audit

st.set_page_config(page_title='Rewrite audit',page_icon=':material/fact_check:',layout='wide')
render_audit()
