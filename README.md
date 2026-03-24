# Yellow Bank Gen AI Agent

This repository contains the complete specification, conversational workflow, mock backend, UI templates, and CLI testing client for the Yellow Bank Gen AI Agent.

## Deliverables Included

1. **`Yellow_Bank_GenAI_Agent.md`**: Complete architectural, conversational, and edge-case specifications for the Gen AI bot, including intent recognition, OTP workflow, and CSAT flow.
2. **`server.js`**: An Express API middleware demonstrating the Token Optimization (Projection) Layer. It intercepts mock bank backend responses and strips redundant fields to save LLM tokens and prevent hallucination.
3. **`Yellow_Bank_DRM_Templates.json`**: UI JSON schema templates (Carousels and Cards) defining the exact Dynamic Rich Media elements to render in chat interfaces locally using JSON structuring.
4. **`client.js`**: A Node.js CLI script that mimics the active conversational flow, prompting for inputs and hitting the backend APIs to simulate the user journey strictly and safely.

## Getting Started

### Prerequisites
- Node.js (v18+)

### Installation
1. Clone this repository to your local machine:
   ```bash
   git clone https://github.com/aliabrar21/Yellow.AI-Assignment.git
   ```
2. Navigate to the project directory and install the dependencies:
   ```bash
   npm install
   ```

### Running the Application locally
1. Start the mock backend API server (runs on `http://localhost:3000`):
   ```bash
   npm start
   ```

2. In a separate terminal window, start the conversational CLI testing client:
   ```bash
   node client.js
   ```

3. Follow the CLI prompts to test the Yellow Bank agent workflow (Valid input intent: `View Loan Details`).
