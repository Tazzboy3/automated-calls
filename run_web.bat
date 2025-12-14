@echo off
cd /d "%~dp0"
echo Launching Automate Calls Software in Browser...
python -m streamlit run web_app.py
pause