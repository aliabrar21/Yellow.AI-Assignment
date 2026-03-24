const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const API_BASE = 'http://localhost:3000/api';

// Using fetch API (requires Node 18+)
async function postData(endpoint, data) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await response.json();
    } catch (err) {
        console.error(`[API Error] Cannot reach ${API_BASE}${endpoint}`);
        return { status: 'failure' };
    }
}

async function getData(endpoint) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`);
        return await response.json();
    } catch (err) {
        console.error(`[API Error] Cannot reach ${API_BASE}${endpoint}`);
        return { status: 'failure' };
    }
}

function askQuestion(query) {
    return new Promise(resolve => rl.question(`\n> User: ${query}\nBot: `, resolve));
}

async function runConversationalFlow() {
    console.log("==========================================");
    console.log("   YELLOW BANK GEN AI - CLI TEST CLIENT   ");
    console.log("==========================================\n");

    console.log("Bot: Welcome to Yellow Bank! How can I assist you today?");
    const intent = await askQuestion("Type your request (e.g., 'View Loan Details')");

    if (intent.toLowerCase().includes('loan')) {
        console.log("\nBot: I can help you with your loan details. Before we proceed, I need to verify your identity.");
        
        // Slot Collection
        const phone = await askQuestion("Please enter your 10-digit registered phone number:");
        const dob = await askQuestion("Please provide your Date of Birth (DD/MM/YYYY):");

        // Trigger OTP
        console.log("\n[SYSTEM] Calling /api/triggerOTP...");
        const otpResponse = await postData('/triggerOTP', { phone_number: phone, dob });

        if (otpResponse.status === 'success') {
            console.log(`Bot: ${otpResponse.message}. (For this mock test, use OTP: 1234)`);
            let otpSuccess = false;

            // OTP Max 3 Attempts Loop
            for (let i = 1; i <= 3; i++) {
                const userOTP = await askQuestion("Enter OTP:");
                console.log("[SYSTEM] Calling /api/verifyOTP...");
                const verifyRes = await postData('/verifyOTP', { otp: userOTP });

                if (verifyRes.status === 'success') {
                    console.log("Bot: Authentication successful!");
                    otpSuccess = true;
                    break;
                } else {
                    console.log(`Bot: Invalid OTP. You have ${3 - i} attempts left.`);
                }
            }

            if (!otpSuccess) {
                console.log("\nBot: Authentication failed. Terminating session.");
                rl.close();
                return;
            }

            // Fetch Loan Accounts
            console.log("\n[SYSTEM] Fetching Loan Accounts...");
            const accountsRes = await getData('/getLoanAccounts');
            const accounts = accountsRes.data;

            console.log("\nBot: Here are your active loan accounts.");
            console.log("\n--- DYNAMIC RICH MEDIA CAROUSEL ---");
            accounts.forEach((acc, idx) => {
                console.log(`${idx + 1}. [${acc.loan_type}] Account: XXXX-${acc.loan_account_id.slice(-4)} | Tenure: ${acc.tenure} months`);
            });
            console.log("-----------------------------------");

            const accountChoice = await askQuestion(`Select an account by typing its ID (e.g., ${accounts[0].loan_account_id}):`);

            // Fetch Loan Details
            console.log("\n[SYSTEM] Fetching details for:", accountChoice);
            const detailsRes = await postData('/getLoanDetails', { loan_account_id: accountChoice });

            if (detailsRes.status === 'success') {
                const d = detailsRes.data;
                console.log("\n--- DYNAMIC RICH MEDIA CARD ---");
                console.log(`PENDING PRINCIPAL: ₹${d.principal_pending}`);
                console.log(`PENDING INTEREST: ₹${d.interest_pending}`);
                console.log(`TENURE: ${d.tenure} months | INTEREST RATE: ${d.interest_rate}%`);
                console.log(`NOMINEE: ${d.nominee}`);
                console.log("-------------------------------");
                
                // CSAT Output
                console.log("\nBot: Here is the information you requested. Is there anything else you need?");
                const csatTrigger = await askQuestion('Type "Rate our chat" to trigger CSAT, or anything else to exit:');
                
                if (csatTrigger.toLowerCase().includes('rate')) {
                    console.log("\n--- QUICK REPLIES [CSAT] ---");
                    console.log("1. Good | 2. Average | 3. Bad");
                    const rating = await askQuestion("Select rating (Good/Average/Bad):");
                    const feedback = await askQuestion("Please provide any additional feedback:");

                    console.log("[SYSTEM] Calling /api/submitCSAT...");
                    await postData('/submitCSAT', { rating, feedback });
                    console.log("Bot: Thanks for your feedback! Have a great day ahead.");
                } else {
                    console.log("Bot: Thank you for banking with Yellow Bank!");
                }
            } else {
                console.log("Bot: Sorry, I couldn't find the details for that loan account.");
            }

        } else {
            console.log("Bot: Sorry, we encountered an error setting up authentication.");
        }
    } else {
        console.log("Bot: Currently I'm configured to demonstrate 'View Loan Details'. Please restart the script and try that intent!");
    }

    rl.close();
}

runConversationalFlow();
