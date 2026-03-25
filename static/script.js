// 1. Display the selected file name
document.getElementById('resumeFile').addEventListener('change', function(e) {
    const fileName = e.target.files[0] ? e.target.files[0].name : "No file chosen";
    document.getElementById('fileNameDisplay').innerText = fileName;
});

// 2. The Main Scanner Function
async function runScanner() {
    const jobDesc = document.getElementById('jobDesc').value;
    const fileInput = document.getElementById('resumeFile');
    const btn = document.getElementById('scanBtn');
    const downloadSec = document.getElementById('downloadSection');

    if (!jobDesc || fileInput.files.length === 0) {
        alert("Please paste the Job Description and upload a PDF Resume.");
        return;
    }

    // UI Loading State
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i> Analyzing...';
    btn.disabled = true;
    
    // Hide download button if it was open from a previous scan
    if (downloadSec) downloadSec.style.display = 'none';

    // Reset cards to loading text
    document.getElementById('scoreContent').innerHTML = "Calculating...";
    document.getElementById('missingContent').innerHTML = "Scanning...";
    document.getElementById('tipsContent').innerHTML = "Generating...";
    document.getElementById('matchedContent').innerHTML = "Analyzing matches...";

    try {
        const formData = new FormData();
        formData.append("job_description", jobDesc);
        formData.append("resume_file", fileInput.files[0]);

        // Fetch from local Python server
        const response = await fetch("/api/score", {
            method: "POST",
            body: formData
        });

        if (!response.ok) throw new Error("Backend connection failed.");
        
        const jsonResponse = await response.json();
        const aiData = jsonResponse.data; 

        // Populate Card 1 (Score & Summary)
        let scoreColor = aiData.match_score >= 80 ? 'text-success' : (aiData.match_score >= 50 ? 'text-warning' : 'text-danger');
        document.getElementById('scoreContent').innerHTML = `
            <h2 class="${scoreColor} fw-bold text-center mb-2">${aiData.match_score}/100</h2>
            <p class="small text-dark">${aiData.summary}</p>
        `;

        // Populate Card 2 (Missing Skills)
        let missingHtml = "";
        aiData.missing_keywords.forEach(keyword => {
            missingHtml += `<span class="tag missing">${keyword}</span>`;
        });
        document.getElementById('missingContent').innerHTML = missingHtml || "None found!";

        // Populate Card 4 (Improvement Tips)
        let tipsHtml = "<ul class='ps-3 mb-0 text-dark'>";
        aiData.recommendations.forEach(rec => {
            tipsHtml += `<li class="mb-1">${rec}</li>`;
        });
        tipsHtml += "</ul>";
        document.getElementById('tipsContent').innerHTML = tipsHtml;

        // Populate Card 3 (Matched Skills)
        let matchedHtml = "";
        if (aiData.matched_skills && aiData.matched_skills.length > 0) {
            aiData.matched_skills.forEach(skill => {
                matchedHtml += `<span class="tag matched"><i class="fa-solid fa-check me-1"></i>${skill}</span>`;
            });
        } else {
            matchedHtml = "<span class='text-muted small'>No exact matches found.</span>";
        }
        document.getElementById('matchedContent').innerHTML = matchedHtml;

        // 🚀 REVEAL THE DOWNLOAD BUTTON
        if (downloadSec) {
            downloadSec.style.display = 'block';
        } else {
            console.error("CRITICAL ERROR: Could not find id='downloadSection' in your HTML!");
        }

    } catch (error) {
        console.error("Error:", error);
        alert("Scan failed. Ensure your Python backend is running!");
    } finally {
        // Reset Analyze Button
        btn.innerHTML = 'Analyze Resume';
        btn.disabled = false;
    }
}

// 🖨️ 3.  PDF Generation Engine
function downloadReport() {
    const element = document.getElementById('resultsGrid');
    const dlBtn = document.querySelector('#downloadSection button');
    
    // Save original text to restore later
    const originalText = dlBtn.innerHTML;
    dlBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i> Generating PDF...';

    // 🚀 THE FIX: Upgraded Configuration
    const opt = {
        margin:       0.3,
        filename:     'ATS_Resume_Evaluation.pdf',
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { 
            scale: 2, 
            useCORS: true,
            scrollY: 0,                   // FIX 1: Stops the "scrolled down" blank page bug
            backgroundColor: '#0f172a'    // FIX 2: Gives the PDF a sleek dark background behind the white cards
        },
        jsPDF:        { unit: 'in', format: 'letter', orientation: 'landscape' }
    };

    // Build and Download!
    html2pdf().set(opt).from(element).save().then(() => {
        // Reset the button text when finished
        dlBtn.innerHTML = originalText;
    });
}