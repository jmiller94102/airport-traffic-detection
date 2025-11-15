---
description: Quickly recover project context after /clear or session loss
---

# Context Recovery Protocol

**Purpose**: Restore full project context in ~30 seconds after `/clear` or starting a new session.

**Usage**: `/recover-context`

---

## What This Command Does

1. **Loads Project Requirements**: Reads project-requirements.md for aviation safety system architecture
2. **Loads Current Progress**: Reads TASKS.md for current status and next steps (if it exists)
3. **Shows Recent Activity**: Displays recent git commits (if git repo exists)
4. **Identifies Next Actions**: Highlights current phase and pending implementation tasks
5. **Displays Blockers**: Shows any documented blockers requiring attention

---

## Instructions for Claude Code

Execute the following steps:

### Step 1: Load project-requirements.md
Read `project-requirements.md` to understand:
- Aviation Safety Monitor system architecture
- 6-hour hackathon implementation phases
- Core functional requirements (FR-1 to FR-16)
- Pattern detection algorithms
- Tech stack: FastAPI, WebSocket, SQLite, vanilla JS frontend

### Step 2: Load TODO.md
Read `TODO.md` to understand:
- Current implementation status and known issues
- High/Medium/Low priority tasks
- Testing checklist status
- Frontend issues (playback, visualization, etc.)
- Backend pending work (pattern detection, state tracking)
- Known blockers or issues

### Step 3: Check Git Status (if applicable)
```bash
# Only if .git directory exists
git log --oneline -10
git status
```

### Step 4: Summarize Context
Present to the user:
```
## Context Recovered - Aviation Safety Monitor

**Project**: Flight Traffic Detection System (6-hour hackathon)
**Phase**: [Current phase from TASKS.md or "Not started yet"]

**Recent Progress**:
- [Last 2-3 completed items from TODO.md or SESSION_SUMMARY.md]

**Current Status**:
- [What's currently working/complete from TODO.md]
- Phase 1 (Frontend): Complete with playback controls
- Phase 2-4 (Backend): Pending implementation

**High Priority Items**:
- [Top 3 items from TODO.md High Priority section]

**Known Issues**:
- [Critical/Major issues from TODO.md Known Issues section]

**Blockers** (if any):
- [Any blockers listed in TODO.md, or "None currently"]

**Tech Stack Ready**:
- Python 3.11+ with venv
- FastAPI for backend
- WebSocket support
- SQLite for persistence
- Vanilla JS frontend

**Ready to proceed with**: [Suggested next step based on project-requirements.md phases]
```

### Step 5: Ask for Confirmation
Ask the user:
```
Would you like me to:
1. Continue with [next phase/task from project-requirements.md]
2. Address blockers first
3. Review project requirements
4. Work on something else
```

---

## Expected Output

**Token Usage**: ~800-1000 tokens
**Time Required**: ~30 seconds
**Result**: Full context restored, ready to continue work

---

## Notes

- This command is designed for context efficiency
- It relies on TODO.md being kept up-to-date with issues and next steps
- Before using `/clear`, always update TODO.md with current status and blockers
- Frontend is mostly complete, backend pattern detection is the priority
