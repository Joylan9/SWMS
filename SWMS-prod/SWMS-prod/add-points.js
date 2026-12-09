// Usage: node add-points.js <points> [userId]
const points = parseInt(process.argv[2] || '200', 10);
const userId = process.argv[3] || 'usr_demo_customer';

async function run() {
    const loginRes = await fetch('http://localhost:3000/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@swms.local', password: 'admin123' }),
    });
    const { token } = await loginRes.json();

    const res = await fetch('http://localhost:3000/api/admin/rewards/adjust-points', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            userId,
            points,
            reason: `Manual credit of ${points} points`,
        }),
    });

    const data = await res.json();
    console.log(`✅ Successfully added ${points} points! New balance entry:`, data);
}

run().catch(console.error);
