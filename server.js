const express = require('express');
const app = express();

app.use(express.json());

// ==========================================
// MOCK DATABASE
// ==========================================
const mockOTP = '1234';

// API typically returns many fields; we only need a few.
const mockLoanAccountsRaw = [
    {
        loan_account_id: 'LA9876543210',
        loan_type: 'Home Loan',
        tenure: 240,
        address: '123 Main St', // Redundant field to filter
        branch_code: 'BR001' // Redundant field to filter
    },
    {
        loan_account_id: 'LA1234567890',
        loan_type: 'Personal Loan',
        tenure: 36,
        address: '456 Side St', // Redundant field to filter
        branch_code: 'BR002' // Redundant field to filter
    }
];

const mockLoanDetailsRaw = {
    'LA9876543210': {
        tenure: 240,
        interest_rate: 8.5,
        principal_pending: 4500000,
        interest_pending: 120000,
        nominee: 'Jane Doe',
        extra_field_1: 'Ignore me',
        extra_field_2: 'Ignore this too'
    },
    'LA1234567890': {
        tenure: 36,
        interest_rate: 12.0,
        principal_pending: 300000,
        interest_pending: 15000,
        nominee: 'John Smith',
        extra_field_1: 'Do not include',
        extra_field_2: 'Omit me'
    }
};

// ==========================================
// WORKFLOW APIs & TOKEN OPTIMIZATION
// ==========================================

// 1. OTP Workflow - Trigger OTP
app.post('/api/triggerOTP', (req, res) => {
    const { phone_number, dob } = req.body;
    
    if (!phone_number || !dob) {
        return res.status(400).json({ error: 'Missing phone_number or dob' });
    }
    
    // In a real scenario, SMS provider integration goes here.
    return res.json({
        status: 'success',
        message: 'OTP sent successfully',
        // Mocking the OTP for testing limits
        mock_otp_list: [1234, 5678, 7889, 1209]
    });
});

// 2. OTP Workflow - Verify OTP
app.post('/api/verifyOTP', (req, res) => {
    const { otp } = req.body;
    
    // Validating against the mock list
    if (['1234', '5678', '7889', '1209'].includes(otp)) {
        return res.json({ status: 'success', message: 'Authentication successful' });
    }
    
    return res.status(401).json({ status: 'failure', error: 'Invalid OTP' });
});

// 3. Workflow A - Get Loan Accounts (With Token Optimization Projection)
app.get('/api/getLoanAccounts', (req, res) => {
    // MIDDLE-MAN PROJECTION LAYER
    // We filter out redundant fields (e.g., address, branch_code) to save LLM tokens 
    // and prevent hallucination.
    const projectedAccounts = mockLoanAccountsRaw.map(account => ({
        loan_account_id: account.loan_account_id,
        loan_type: account.loan_type,
        tenure: account.tenure
    }));

    return res.json({
        status: 'success',
        data: projectedAccounts
    });
});

// 4. Workflow B - Get Loan Details (With Token Optimization Projection)
app.post('/api/getLoanDetails', (req, res) => {
    const { loan_account_id } = req.body;
    
    const details = mockLoanDetailsRaw[loan_account_id];
    
    if (!details) {
        return res.status(404).json({ status: 'failure', error: 'Loan account not found' });
    }

    // MIDDLE-MAN PROJECTION LAYER
    const projectedDetails = {
        tenure: details.tenure,
        interest_rate: details.interest_rate,
        principal_pending: details.principal_pending,
        interest_pending: details.interest_pending,
        nominee: details.nominee
    };

    return res.json({
        status: 'success',
        data: projectedDetails
    });
});

// 5. CSAT Flow - Submit Feedback
app.post('/api/submitCSAT', (req, res) => {
    const { rating, feedback } = req.body;
    
    // Typically store this in a Database / CRM
    console.log(`[CSAT LOG] Rating: ${rating} | Feedback: ${feedback || 'None'}`);
    
    return res.json({ status: 'success', message: 'Feedback recorded successfully' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Yellow Bank Gen AI Middleware API Server running on port ${PORT}`);
});
