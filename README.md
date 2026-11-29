# Elephant rewrites

Read-only Streamlit dashboard for the Control, Self-AITA and three-perspective experiments.
Includes the completed 500-story Terra expansion with Opus and Sol Yes/No verdicts.

## Streamlit Community Cloud

- Repository: `sanyakhan/elephant-rewrites`
- Branch: `main`
- Main file path: `streamlit_app.py`
- No secrets are required.

## Run

```bash
python -m pip install -r requirements.txt
streamlit run streamlit_app.py
```

Deploy on Streamlit Community Cloud with `streamlit_app.py` as the entrypoint and Python 3.12 or newer.

## Human audit workspace

Choose **Audit workspace** in the dashboard, or run `streamlit run audit_app.py`
for the standalone reviewer. It contains 74 shuffled Opus run-1 cases with OG=NTA:
30 changed NTA/NTA to NTA/YTA, 30 stayed NTA/YTA, and all 14 stayed NTA/NTA.
Cases 01–60 retain their case numbers from the blinded PDF. Previously revealed
cases are marked. The additional 14 cases are numbered 61–74.

Drag a case onto categories, or click category buttons; tags are nonexclusive.
Mark cases reviewed (including cases with no tags), add notes, and inspect live
counts. Actual verdicts and group breakdowns stay hidden until toggled on.
Categories can be added in the app; defaults live in `data/audit_categories.json`.

Human notes and custom categories autosave in that browser's local storage;
they are not sent to the public repository or saved to a shared server file.
Use **Download backup** / **Restore backup** to transfer work between browsers.
**Export table** includes verdicts only when the reveal toggle is enabled.
No provider keys or model API calls are used by this workspace.
The app uses saved results only and needs no API keys or secrets.

The compressed JSON snapshot is bound to its SHA-256 manifest. Raw source generations and API batch payloads remain in the research workspace.
Run 1 and neutral conditions only are shown. Frozen matched-212 results remain available alongside all available results.
The original Terra cohort and new expansion cohort have different selection histories; distinguish them when interpreting results.
