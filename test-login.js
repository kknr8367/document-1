console.log('=== TESTING ADMIN LOGIN ===\n');

const API_URL = 'https://pdf-platform-backend-15713977719.us-central1.run.app/api';

fetch(`${API_URL}/auth/admin/login`, {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        email: 'admin@garudaexams.com',
        password: 'Admin@123'
    })
})
.then(async response => {
    console.log('Status:', response.status);
    console.log('Status Text:', response.statusText);
    const data = await response.json();
    console.log('Response:', JSON.stringify(data, null, 2));
    
    if (data.success) {
        console.log('\n✅ LOGIN SUCCESSFUL!');
        console.log('Token:', data.token.substring(0, 50) + '...');
    } else {
        console.log('\n❌ LOGIN FAILED!');
        console.log('Error:', data.error);
    }
})
.catch(error => {
    console.error('Network Error:', error);
});
