import streamlit as st
import time
import pandas as pd
import os
from dotenv import load_dotenv
from main import CallAutomator, AutoResponder

# Load environment variables from .env file
load_dotenv()

# Set page configuration
st.set_page_config(page_title="Automate Calls Software", page_icon="📞")

# Authentication State
if "logged_in" not in st.session_state:
    st.session_state.logged_in = False

if not st.session_state.logged_in:
    st.title("🔒 Login Required")
    password = st.text_input("Enter Password", type="password")
    if st.button("Login"):
        if password == "admin123":  # Simple hardcoded password
            st.session_state.logged_in = True
            st.rerun()
        else:
            st.error("Incorrect password")
else:
    # Logout button in sidebar
    with st.sidebar:
        if st.button("Logout"):
            st.session_state.logged_in = False
            st.rerun()

    st.title("📞 Automate Calls Dashboard")
    st.write("Manage and run your automated calling batches directly from the browser.")

    # Input section
    st.subheader("Target List")
    default_numbers = "+1-555-0101\n+1-555-0102\n+1-555-0103\n+1-555-0104"
    targets_input = st.text_area("Enter phone numbers (one per line):", value=default_numbers, height=150)

    # Action section
    if st.button("Start Automation Batch", type="primary"):
        # Parse the input string into a list
        targets = [line.strip() for line in targets_input.split('\n') if line.strip()]
        
        if not targets:
            st.error("Please enter at least one phone number.")
        else:
            st.info(f"Starting batch for {len(targets)} targets...")
            
            # UI Elements for feedback
            progress_bar = st.progress(0)
            status_text = st.empty()
            log_area = st.code("Initializing...", language="text")
            logs = []

            def update_ui(message, progress):
                # Update progress bar
                progress_bar.progress(progress)
                # Update status text
                status_text.text(message)
                # Append to logs
                logs.append(message)
                log_area.code("\n".join(logs), language="text")

            # Run the logic from main.py
            app = CallAutomator(targets)
            app.run_batch(callback=update_ui)
            
            st.success("Batch processing completed!")
            
            # Show final results table
            st.subheader("Results Summary")
            
            df = pd.DataFrame(app.results)
            st.table(df)
            
            st.download_button(
                label="Download Results CSV",
                data=df.to_csv(index=False).encode('utf-8'),
                file_name='call_results.csv',
                mime='text/csv',
            )

    # Auto-Responder Simulation Section
    st.markdown("---")
    st.subheader("🤖 Missed Call Auto-Responder")
    st.write("Simulate an incoming call that goes unanswered to test the SMS response.")
    
    col1, col2 = st.columns(2)
    with col1:
        ar_caller_name = st.text_input("Caller Name", value="Jane Doe")
    with col2:
        ar_caller_number = st.text_input("Caller Number", value="+1-555-0999")
        
    ar_business_name = st.text_input("Business Name", value="My Company")
    
    with st.expander("Twilio Configuration (Optional)"):
        twilio_sid = st.text_input("Account SID", value=os.getenv("TWILIO_ACCOUNT_SID", ""), help="Found in Twilio Console")
        twilio_token = st.text_input("Auth Token", value=os.getenv("TWILIO_AUTH_TOKEN", ""), type="password", help="Found in Twilio Console")
        twilio_from = st.text_input("Twilio Phone Number", value=os.getenv("TWILIO_FROM_NUMBER", ""), help="e.g., +1234567890")
    
    if st.button("Simulate Missed Call"):
        responder = AutoResponder(ar_business_name, twilio_sid, twilio_token, twilio_from)
        with st.spinner("Processing missed call..."):
            msg = responder.handle_missed_call(ar_caller_name, ar_caller_number)
        
        st.success("Auto-response sent successfully!")
        st.info(f"📩 **SMS Content:** {msg}")