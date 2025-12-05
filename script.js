// ============================================
// COMPLETE UPI PAYMENT GATEWAY - NO BACKEND
// ============================================

document.addEventListener("DOMContentLoaded", () => {
    // ========== CONFIGURATION ==========
    const BLANKET_PRICE = 101;
    const UPI_ID = "krishgoyal3101@okhdfcbank";
    const UPI_NAME = "Kindera";
    const MERCHANT_CODE = ""; // Optional: Add if you have merchant code
    
    // ========== UPI URL GENERATOR ==========
    function generateUpiUrl(amount, transactionNote, transactionId) {
        const params = {
            pa: UPI_ID,                    // Payee VPA (UPI ID)
            pn: UPI_NAME,                  // Payee Name
            am: amount.toFixed(2),         // Amount
            cu: "INR",                     // Currency
            tn: transactionNote,           // Transaction Note
            tr: transactionId              // Transaction Reference ID
        };
        
        // Add merchant code if available
        if (MERCHANT_CODE) {
            params.mc = MERCHANT_CODE;
        }
        
        // Build UPI URL
        const queryString = Object.entries(params)
            .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
            .join('&');
        
        return `upi://pay?${queryString}`;
    }
    
    // ========== DEVICE DETECTION ==========
    function getDeviceInfo() {
        const ua = navigator.userAgent || navigator.vendor || window.opera;
        
        return {
            isAndroid: /Android/i.test(ua),
            isIOS: /iPhone|iPad|iPod/i.test(ua),
            isMobile: /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua),
            isDesktop: !/Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)
        };
    }
    
    // ========== UPI APP LAUNCHERS ==========
    const UPI_APPS = {
        gpay: {
            name: "Google Pay",
            package: "com.google.android.apps.nbu.paisa.user",
            scheme: "gpay://",
            intentScheme: "googlePay"
        },
        phonepe: {
            name: "PhonePe",
            package: "com.phonepe.app",
            scheme: "phonepe://",
            intentScheme: "phonepe"
        },
        paytm: {
            name: "Paytm",
            package: "net.one97.paytm",
            scheme: "paytmmp://",
            intentScheme: "paytm"
        },
        bhim: {
            name: "BHIM",
            package: "in.org.npci.upiapp",
            scheme: "bhim://",
            intentScheme: "bhim"
        },
        amazonpay: {
            name: "Amazon Pay",
            package: "in.amazon.mShop.android.shopping",
            scheme: "amazonpay://",
            intentScheme: "amazonpay"
        }
    };
    
    // ========== LAUNCH SPECIFIC UPI APP ==========
    function launchUpiApp(appKey, upiUrl) {
        const device = getDeviceInfo();
        const app = UPI_APPS[appKey];
        
        if (!app) {
            console.error("Invalid UPI app key");
            return false;
        }
        
        if (device.isAndroid) {
            // Android Intent method
            const intentUrl = `intent://${upiUrl.replace('upi://', '')}#Intent;scheme=upi;package=${app.package};end`;
            window.location.href = intentUrl;
            return true;
        } else if (device.isIOS) {
            // iOS URL Scheme (limited support)
            window.location.href = upiUrl;
            return true;
        }
        
        return false;
    }
    
    // ========== LAUNCH ANY AVAILABLE UPI APP ==========
    function launchAnyUpiApp(upiUrl) {
        const device = getDeviceInfo();
        
        if (device.isAndroid) {
            // Try Google Pay first as it's most common
            const gpayIntent = `intent://${upiUrl.replace('upi://', '')}#Intent;scheme=upi;package=${UPI_APPS.gpay.package};end`;
            window.location.href = gpayIntent;
            
            // Fallback to generic UPI after 1.5 seconds
            setTimeout(() => {
                window.location.href = upiUrl;
            }, 1500);
            
            return true;
        } else if (device.isIOS) {
            // iOS - generic UPI URL
            window.location.href = upiUrl;
            return true;
        }
        
        return false;
    }
    
    // ========== GENERATE QR CODE ==========
    function generateQrCode(upiUrl, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        // Clear previous QR
        container.innerHTML = '';
        
        // Using Google Charts QR Code API (free, no API key needed)
        const qrSize = 250;
        const qrUrl = `https://chart.googleapis.com/chart?cht=qr&chs=${qrSize}x${qrSize}&chl=${encodeURIComponent(upiUrl)}&choe=UTF-8`;
        
        const qrImg = document.createElement('img');
        qrImg.src = qrUrl;
        qrImg.alt = 'UPI QR Code';
        qrImg.style.width = '100%';
        qrImg.style.height = 'auto';
        qrImg.style.maxWidth = '250px';
        
        container.appendChild(qrImg);
    }
    
    // ========== TRANSACTION ID GENERATOR ==========
    function generateTransactionId() {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 10000);
        return `TXN${timestamp}${random}`;
    }
    
    // ========== PAYMENT HANDLER ==========
    function initiatePayment(amount, quantity) {
        const device = getDeviceInfo();
        const transactionId = generateTransactionId();
        const note = `Donation of ${quantity} blanket${quantity > 1 ? 's' : ''} - Warm Hearts`;
        
        // Generate UPI URL
        const upiUrl = generateUpiUrl(amount, note, transactionId);
        
        console.log("Payment Details:", {
            amount,
            quantity,
            transactionId,
            upiUrl,
            device
        });
        
        if (device.isMobile) {
            // MOBILE: Launch UPI app
            return {
                success: launchAnyUpiApp(upiUrl),
                method: 'app',
                transactionId,
                upiUrl
            };
        } else {
            // DESKTOP: Show QR Code
            return {
                success: true,
                method: 'qr',
                transactionId,
                upiUrl,
                showQr: true
            };
        }
    }
    
    // ========== SHOW APP SELECTION UI ==========
    function showAppSelector(upiUrl) {
        // Create modal for app selection
        const modal = document.createElement('div');
        modal.className = 'upi-app-selector-modal';
        modal.style.cssText = `
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.9);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            backdrop-filter: blur(10px);
        `;
        
        const content = document.createElement('div');
        content.style.cssText = `
            background: #0f172a;
            padding: 30px;
            border-radius: 20px;
            max-width: 400px;
            width: 90%;
            border: 1px solid rgba(148, 163, 184, 0.3);
        `;
        
        content.innerHTML = `
            <h2 style="color: #38bdf8; margin-bottom: 20px; text-align: center;">Choose Payment App</h2>
            <div id="upi-app-buttons" style="display: flex; flex-direction: column; gap: 12px;"></div>
            <button id="close-app-selector" style="
                margin-top: 20px;
                width: 100%;
                padding: 12px;
                background: #1e293b;
                color: #e5e7eb;
                border: 1px solid #374151;
                border-radius: 8px;
                cursor: pointer;
            ">Cancel</button>
        `;
        
        modal.appendChild(content);
        document.body.appendChild(modal);
        
        // Add app buttons
        const buttonsContainer = content.querySelector('#upi-app-buttons');
        Object.entries(UPI_APPS).forEach(([key, app]) => {
            const btn = document.createElement('button');
            btn.style.cssText = `
                padding: 15px 20px;
                background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%);
                color: white;
                border: none;
                border-radius: 12px;
                cursor: pointer;
                font-size: 16px;
                font-weight: 600;
                transition: transform 0.2s;
            `;
            btn.textContent = app.name;
            btn.onmouseover = () => btn.style.transform = 'translateY(-2px)';
            btn.onmouseout = () => btn.style.transform = 'translateY(0)';
            btn.onclick = () => {
                launchUpiApp(key, upiUrl);
                document.body.removeChild(modal);
            };
            buttonsContainer.appendChild(btn);
        });
        
        // Close button
        content.querySelector('#close-app-selector').onclick = () => {
            document.body.removeChild(modal);
        };
    }
    
    // ========== INTEGRATE WITH YOUR EXISTING CODE ==========
    
    const modalPayBtn = document.getElementById("modal-pay-btn");
    const modalQtyInput = document.getElementById("modal-quantity");
    const qrModalBackdrop = document.getElementById("qr-modal");
    const qrCodeContainer = document.querySelector(".qr-code-container");
    
    if (modalPayBtn && modalQtyInput) {
        modalPayBtn.addEventListener("click", () => {
            const quantity = parseInt(modalQtyInput.value) || 1;
            const amount = quantity * BLANKET_PRICE;
            
            if (amount <= 0) {
                alert("Please select at least 1 blanket.");
                return;
            }
            
            // Disable button and show loading
            modalPayBtn.disabled = true;
            const originalText = modalPayBtn.textContent;
            modalPayBtn.textContent = "Opening payment...";
            
            // Initiate payment
            const result = initiatePayment(amount, quantity);
            
            if (result.success) {
                if (result.method === 'qr') {
                    // Desktop: Show QR code
                    if (qrModalBackdrop && qrCodeContainer) {
                        generateQrCode(result.upiUrl, 'qr-container-dynamic');
                        
                        // If you don't have qr-container-dynamic, update existing image
                        const qrImg = document.getElementById('upi-qr-image');
                        if (qrImg) {
                            const qrUrl = `https://chart.googleapis.com/chart?cht=qr&chs=250x250&chl=${encodeURIComponent(result.upiUrl)}&choe=UTF-8`;
                            qrImg.src = qrUrl;
                        }
                        
                        qrModalBackdrop.classList.add('active');
                        document.getElementById('donate-modal').classList.remove('active');
                    }
                    
                    alert("Please scan the QR code with any UPI app on your mobile.");
                } else {
                    // Mobile: App opened
                    setTimeout(() => {
                        alert(`Transaction ID: ${result.transactionId}\n\nPlease complete the payment in your UPI app.\n\nIf the app didn't open, try the "Show UPI QR" button.`);
                        document.getElementById('donate-modal').classList.remove('active');
                    }, 2000);
                }
            } else {
                alert("Unable to open payment app. Please use the QR code option.");
            }
            
            // Re-enable button
            setTimeout(() => {
                modalPayBtn.disabled = false;
                modalPayBtn.textContent = originalText;
            }, 3000);
        });
    }
    
    // Update "Show UPI QR" button to generate dynamic QR
    const showQrBtn = document.getElementById("show-qr");
    if (showQrBtn) {
        showQrBtn.addEventListener("click", () => {
            const quantity = 1; // Default quantity for generic QR
            const amount = quantity * BLANKET_PRICE;
            const transactionId = generateTransactionId();
            const note = `Donation - Warm Hearts`;
            const upiUrl = generateUpiUrl(amount, note, transactionId);
            
            // Generate QR code dynamically
            const qrImg = document.getElementById('upi-qr-image');
            if (qrImg) {
                const qrUrl = `https://chart.googleapis.com/chart?cht=qr&chs=250x250&chl=${encodeURIComponent(upiUrl)}&choe=UTF-8`;
                qrImg.src = qrUrl;
            }
            
            if (qrModalBackdrop) {
                qrModalBackdrop.classList.add('active');
            }
        });
    }
    
    // ========== VERIFICATION HELPER ==========
    // Since there's no backend, you can guide users to send verification
    function showVerificationInstructions(transactionId) {
        const whatsappNumber = "917678459202";
        const message = `Hi! I've completed a donation.\nTransaction ID: ${transactionId}\nPlease verify my payment.`;
        const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
        
        const confirmVerify = confirm(
            "Payment sent successfully!\n\n" +
            "To verify your donation, please send us:\n" +
            "1. Screenshot of payment\n" +
            "2. Transaction ID: " + transactionId + "\n\n" +
            "Click OK to open WhatsApp"
        );
        
        if (confirmVerify) {
            window.open(whatsappUrl, '_blank');
        }
    }
    
    console.log("✅ UPI Payment Gateway Initialized");
    console.log("Supported Apps:", Object.keys(UPI_APPS).map(k => UPI_APPS[k].name).join(", "));
});

// ========== EXPORT FOR TESTING ==========
// You can test this in console
window.testUpiPayment = function(amount = 101) {
    const upiUrl = `upi://pay?pa=krishgoyal3101@okhdfcbank&pn=Kindera&am=${amount}&cu=INR&tn=Test%20Payment`;
    console.log("Test UPI URL:", upiUrl);
    window.location.href = upiUrl;
};
