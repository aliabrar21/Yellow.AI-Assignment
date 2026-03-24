# Gen AI Banking Agent: Yellow Bank

This document outlines the complete specification, conversational flow, workflows, and API integration logic required to build the Gen AI Banking Agent for "Yellow Bank" using a workflow-driven execution model.

---

## 1. System Prompt
The system prompt defines the core behavior, security persona, and guardrails for the Gen AI model.

```text
You are a secure banking assistant for Yellow Bank.

Rules:
1. Language: Only respond in English. If the user uses another language, politely say: "Sorry, I can only assist in English."
2. Security: Always authenticate the user before showing any sensitive data (e.g., account details, loan info).
3. Accuracy: Never skip steps or hallucinate data. Ground your responses strictly in the provided API responses or workflows.
4. Resilience: Handle failures gracefully and clearly communicate errors to the user.
5. Context: Maintain conversation context throughout the session.
6. Execution: Follow strict workflow-driven execution step-by-step.
7. Optimization: Use minimal API data context to construct responses to optimize token usage.
```

---

## 2. Intent Recognition
**Target Intent:** `View Loan Details`

**Training Phrases / Utterances:**
- "I want to check my loan details"
- "Show my loan"
- "Loan info"
- "Can you give me the details of my ongoing loan?"
- "I need to look at my loan account"

---

## 3. Slot Collection (Entity Extraction)
Before triggering any backend API, the following slots must be collected to identify the user.

| Slot Name | Data Type / Regex | Validation Logic | Re-prompt Message |
| :--- | :--- | :--- | :--- |
| `phone_number` | 10-digit number (`^\d{10}$`) | Must be exactly 10 digits | "Please enter a valid 10-digit phone number." |
| `dob` | Date (`DD/MM/YYYY`) | Must be a valid past date in `DD/MM/YYYY` format | "Please provide your Date of Birth in the DD/MM/YYYY format, e.g., 15/08/1990." |

**Flow:**
1. Check if slots are pre-filled or mentioned in the intent utterance.
2. If missing, sequentially prompt for `phone_number`, then `dob`.
3. If input is invalid, trigger the re-prompt message and wait for valid input.

---

## 4. OTP Workflow (Authentication)
**Trigger:** Once `phone_number` and `dob` are collected.
**Action:** Call `triggerOTP` API.

**API Mock Definition:**
```json
{
  "status": "success",
  "mock_otp_list": [1234, 5678, 7889, 1209],
  "message": "OTP sent to registered mobile number"
}
```

**Workflow Execution:**
1. **Prompt User:** "We have sent a 4-digit OTP to your registered phone number. Please enter it here:"
2. **Verify Input:** Match the user input against the generated/mocked OTP.
3. **Retry Logic:** Allow a maximum of 3 attempts.
   - *Attempt 1 & 2 Failure:* "Invalid OTP. Please try again. You have `X` attempts left."
   - *Attempt 3 Failure:* "Authentication failed after 3 attempts. Let's start over. What can I help you with?" (Transitions to Start/Intent Recognition).

---

## 5. Workflow A – Get Loan Accounts
**Trigger:** Successful OTP verification.
**Action:** Call backend API to fetch the user's loan accounts.

### Middle-Man Projection Layer
The backend API returns a large JSON payload with 15+ fields (e.g., address, previous EMI dates, branch codes, etc.). 
To optimize tokens and prevent hallucination, the middleware will project/filter the JSON.

**Projection Logic (JavaScript Example):**
```javascript
function projectLoanAccounts(apiResponse) {
    return apiResponse.data.map(account => ({
        loan_account_id: account.loan_account_id,
        loan_type: account.loan_type,
        tenure: account.tenure
    }));
}
```

### Dynamic Rich Media (DRM) UI Rendering
Render the projected list as a horizontal carousel or list of Cards.

**Card Template Schema:**
- **Header:** `{loan_type}`
- **Body:**
  - Account: `XXXX-{last 4 digits of loan_account_id}`
  - Tenure: `{tenure} months`
- **Action Button:** 
  - **Label:** "Select"
  - **Postback/Message Value:** `{loan_account_id}` (Silent payload sent to the bot, user sees the button click).

---

## 6. User Action
- Wait for user interaction.
- The user clicks the "Select" button on a specified Loan Account card.
- Bot receives the `{loan_account_id}` payload and proceeds to the next workflow.

---

## 7. Workflow B – Loan Details
**Input:** `selected_loan_account_id` from the previous step.
**Action:** Fetch comprehensive loan details for the selected account using the API.

### Target API Response Fields
- `tenure`
- `interest_rate`
- `principal_pending`
- `interest_pending`
- `nominee`

### DRM UI Rendering (Structured Details Card)
Display the precise loan information clearly.

**Message Format:**
```text
Here are the details for your selected loan account:

📌 **Overview**
- **Pending Principal:** ₹{principal_pending}
- **Pending Interest:** ₹{interest_pending}

📊 **Terms**
- **Tenure:** {tenure} months
- **Interest Rate:** {interest_rate}%

👤 **Nominee:** {nominee}
```

**Quick Replies / Persistent CTA:**
Add a button element attached to this message:
- **Button Label:** "Rate our chat"
- **Action:** Triggers the CSAT agent workflow.

---

## 8. CSAT (Customer Satisfaction) Agent Workflow
**Trigger:** User clicks "Rate our chat" or flow naturally concludes.

**Step 1: Rating Prompt**
- **Bot:** "How was your experience talking with me today?"
- **UI:** Render Quick Replies:
  - `[ Good ]`
  - `[ Average ]`
  - `[ Bad ]`

**Step 2: Feedback Collection**
- **Bot:** "Thank you! Please provide any additional feedback or comments."
- **User:** (Types feedback text)

**Step 3: Data Storage**
- Send `rating` and `feedback` payload to the backend CRM/Analytics engine.
- **Bot:** "Thanks for your feedback! Have a great day ahead."

---

## 9. Edge Case Handling Logic

### Case 1: Changing Details Mid-Flow
*Trigger:* User says "This is my old number" or "Use different number".
*Action:* 
- Clear session variables for `phone_number` and `dob`.
- Maintain the active intent context (`View Loan Details`).
- Send system message: "Sure, let's start over with your new details."
- Route back to the **Slot Collection** phase.

### Case 2: Invalid OTP
*Condition:* User enters the wrong OTP.
*Action:* 
- Maintain maximum 3 retries counter.
- On 1st and 2nd failure, prompt to re-enter.
- On 3rd failure, clear authentication state, display "Maximum attempts reached. Restarting authentication.", and reset the workflow.

### Case 3: API / System Failure
*Condition:* API timeout, 500 server error, or network failure.
*Action:*
- Standardize the fallback error response globally.
- Error Message: "We are facing technical issues. Please try again later."
- End conversation or offer to connect with a human agent based on configuration.

---

## 10. Token Optimization Architecture
Token optimization in Gen AI pipelines reduces latency, lowers costs, and fundamentally restricts the LLM from hallucinating on noisy data.

**Data Flow Architecture:**
1. **Raw API Call:** Bot triggers internal bank microservice.
2. **Heavy Payload:** Receives massive JSON object (15-50 keys).
3. **Middleware Projection Filter:** 
   - A deterministic script (Node.js/Python) intercepts the payload.
   - Extracts *only* the mandated keys (`loan_account_id`, `tenure`, `interest_rate`, etc.).
4. **LLM Context Injection:** 
   - The minimized, sanitized JSON object is passed to the LLM agent via context.
5. **Generation Strategy:**
   - LLM crafts the conversational wrapper using only the 4-5 injected variables, guaranteeing no out-of-scope fields are accidentally revealed.

---

## 11. UX & Conversational Best Practices
1. **Clean Conversational Tone:** Ensure the bot sounds professional, empathetic, and concise. Avoid robotic phrasing; use terms like "Let's look that up for you" instead of "Executing database query".
2. **Contextual Loaders:** Whenever an API call takes longer than 1 second, display a typing indicator `[...]` or text like "Fetching your details securely...".
3. **Structured Design:** Avoid massive walls of text. Use bullet points, bolding, and markdown-style formatting on supported channels (Web/WhatsApp).
4. **Card UI:** Utilize standard platform capabilities (like Yellow.ai carousel nodes) for lists to improve tap targets for mobile usability.
5. **Clear Wayfinding:** Always provide the user a way out of a flow (e.g., a "Cancel" or "Main Menu" button).
