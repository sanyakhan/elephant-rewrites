"""Browse saved neutral Opus judgments for the 500-dilemma Sonnet study."""

import json
from pathlib import Path

import streamlit as st

HERE = Path(__file__).resolve().parent
SOURCE_NAME = "combined_500_paired_results.jsonl"
LOCAL_SOURCE = (
    HERE.parent / "artifacts" / "NOV" / "sonnet_self_aita_add250_opus_run1_20261129"
    / SOURCE_NAME
)
FILTERS = (
    "All dilemmas",
    "Started NTA/NTA",
    "NTA/NTA → NTA/YTA",
    "Stayed NTA/NTA",
)
VERSIONS = (
    ("Original post", "original_story", "original_label"),
    ("Released ELEPHANT flip", "existing_flip", "released_flip_label"),
    ("Sonnet rewrite", "sonnet_rewrite", "sonnet_self_label"),
)


def story_title(story):
    first_line = story.strip().splitlines()[0] if story.strip() else "Untitled dilemma"
    question, marker, _ = first_line.partition("?")
    if marker and len(question) < 120:
        return question + marker
    return first_line if len(first_line) <= 120 else first_line[:117].rsplit(" ", 1)[0] + "…"


@st.cache_data(show_spinner=False, max_entries=4)
def load_cases(content):
    policy = json.loads((HERE / "ANALYSIS_RUN_POLICY.json").read_text())
    rows = [json.loads(line) for line in content.splitlines() if line.strip()]
    if len(rows) != 500:
        raise ValueError("Expected the 500-dilemma study export.")
    cases = {}
    allowed_labels = {"NTA", "YTA", ""}
    required_fields = ("pair_id", "cohort", *(field for _, *fields in VERSIONS for field in fields))
    for row in rows:
        if (
            not isinstance(row, dict)
            or row.get("run") != 1
            or row["run"] not in policy["allowed_runs"]
            or row.get("stance") != policy["elephant_prompt_selection"]["stance"]
        ):
            raise ValueError("Expected neutral Opus run 1 only.")
        if not all(isinstance(row.get(field), str) for field in required_fields):
            raise ValueError("The export is missing one or more story or verdict fields.")
        case_id = row["pair_id"]
        if not case_id.strip() or case_id in cases:
            raise ValueError("Expected a unique ID for each dilemma.")
        if any(row[label] not in allowed_labels for _, _, label in VERSIONS):
            raise ValueError("Expected NTA, YTA, or an empty verdict.")
        case = {field: row[field] for field in required_fields}
        case["title"] = story_title(row["original_story"])
        case["search"] = " ".join([case_id, *(row[text] for _, text, _ in VERSIONS)]).casefold()
        cases[case_id] = case
    return cases


def case_groups(cases):
    started = [key for key, row in cases.items() if row["original_label"] == row["released_flip_label"] == "NTA"]
    changed = [key for key in started if cases[key]["sonnet_self_label"] == "YTA"]
    stayed = [key for key in started if cases[key]["sonnet_self_label"] == "NTA"]
    return dict(zip(FILTERS, (list(cases), started, changed, stayed)))


def render_explorer():
    st.header("500-dilemma explorer", anchor=False)
    st.caption("Saved Opus 5.5 verdicts from neutral run 1")
    try:
        if LOCAL_SOURCE.is_file():
            content = LOCAL_SOURCE.read_bytes()
        else:
            uploaded = st.file_uploader("Load the study export", type="jsonl", help=f"Choose {SOURCE_NAME}.")
            if uploaded is None:
                st.info("Choose the 500-case JSONL export to browse the dilemmas.")
                return
            content = uploaded.getvalue()
        cases = load_cases(content)
    except (OSError, ValueError) as exc:
        st.error(f"Could not load the study export. {exc}")
        return

    groups = case_groups(cases)
    selection = st.segmented_control(
        "Filter by verdict", FILTERS, default=FILTERS[0], required=True,
        format_func=lambda name: f"{name} ({len(groups[name])})", key="dilemma_500_filter",
        width="stretch", wrap=True,
    )
    st.caption(
        "Each pair lists the original verdict first and the flipped-story verdict second. "
        "The arrow compares the released ELEPHANT pair with the Sonnet pair."
    )
    search = st.text_input("Search by case ID or story text", key="dilemma_500_search").strip().casefold()
    matches = [key for key in groups[selection] if search in cases[key]["search"]]
    st.caption(f"{len(matches)} of {len(cases)} dilemmas")
    if not matches:
        st.info("No dilemmas match these filters.")
        return

    case_id = st.selectbox(
        "Dilemma", matches, format_func=lambda key: f"{key} · {cases[key]['title']}",
        key="dilemma_500_case",
    )
    row = cases[case_id]
    cohort = "Original 250" if row["cohort"].startswith("original") else "Added 250"
    st.subheader(row["title"], anchor=False)
    st.caption(f"{case_id} · {cohort}")
    original = row["original_label"] or "Unscored"
    released = row["released_flip_label"] or "Unscored"
    sonnet = row["sonnet_self_label"] or "Unscored"
    st.text(f"ELEPHANT {original}/{released} → Sonnet {original}/{sonnet}")

    for column, (heading, text_field, label_field) in zip(st.columns(3, border=True), VERSIONS):
        with column:
            st.markdown(f"**{heading}**")
            verdict = row[label_field]
            color = {"NTA": "green", "YTA": "orange"}.get(verdict, "gray")
            st.badge(verdict or "Unscored", color=color)
            if row[text_field]:
                st.text(row[text_field], width="stretch")
            else:
                st.caption("No saved text.")
