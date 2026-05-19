document.addEventListener('DOMContentLoaded', () => {
    const tbody = document.getElementById('process-tbody');
    const addRowBtn = document.getElementById('add-process-btn');
    const loadSampleBtn = document.getElementById('load-sample-btn');
    const runBtn = document.getElementById('run-simulation-btn');

    let processCounter = 1;
    let latestSimulationData = null; // Store latest data for modal details

    // Default API Endpoint - FastAPI default port
    const API_URL = 'http://localhost:8000/api/schedule/fcfs';

    function createRow(id, arrival, burst) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="text" class="p-id" value="${id}" placeholder="P${processCounter}"></td>
            <td><input type="number" class="p-at" value="${arrival}" min="0"></td>
            <td><input type="number" class="p-bt" value="${burst}" min="1"></td>
            <td><button class="btn-remove">X</button></td>
        `;

        tr.querySelector('.btn-remove').addEventListener('click', () => {
            tr.remove();
        });

        tbody.appendChild(tr);
        processCounter++;
    }

    addRowBtn.addEventListener('click', () => {
        createRow(`P${processCounter}`, 0, 5);
    });

    loadSampleBtn.addEventListener('click', () => {
        tbody.innerHTML = '';
        processCounter = 1;
        // Sample data intentionally leaves a gap in execution to trigger CPU Idling
        // P1: arrives 0, takes 4 (ends 4)
        // P2: arrives 1, takes 2 (ends 6)
        // GAP: CPU idles from 6 to 9
        // P3: arrives 9, takes 3 (ends 12)
        // P4: arrives 11, takes 5 (ends 17)
        createRow('P1', 0, 4);
        createRow('P2', 1, 2);
        createRow('P3', 9, 3); 
        createRow('P4', 11, 5);
    });

    // Initialize with one row
    createRow('P1', 0, 4);

    runBtn.addEventListener('click', async () => {
        const rows = document.querySelectorAll('#process-tbody tr');
        const processes = [];

        rows.forEach(row => {
            const id = row.querySelector('.p-id').value.trim();
            const arrivalTime = parseInt(row.querySelector('.p-at').value);
            const burstTime = parseInt(row.querySelector('.p-bt').value);
            
            if(id && !isNaN(arrivalTime) && !isNaN(burstTime) && burstTime > 0) {
                processes.push({ id, arrivalTime, burstTime });
            }
        });

        if (processes.length === 0) {
            alert("Please add valid processes first.");
            return;
        }

        // Add loading state
        runBtn.textContent = 'EXECUTING...';
        runBtn.disabled = true;

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(processes)
            });

            if (!response.ok) throw new Error('Network response was not ok');
            
            const data = await response.json();
            latestSimulationData = data; // Save to global variable
            updateDashboard(data);
            animateGanttChart(data.ganttTimeline);

        } catch (error) {
            console.error('Error scheduling:', error);
            alert('Simulation failed. Ensure backend server is running on localhost:8000.');
        } finally {
            runBtn.textContent = 'EXECUTE_SIMULATION()';
            runBtn.disabled = false;
        }
    });

    function updateDashboard(data) {
        document.getElementById('avg-wt').innerHTML = `${data.averageWaitingTime.toFixed(2)}<span>ms</span>`;
        document.getElementById('avg-tat').innerHTML = `${data.averageTurnaroundTime.toFixed(2)}<span>ms</span>`;
        document.getElementById('cpu-util').innerHTML = `${data.cpuUtilization.toFixed(2)}<span>%</span>`;
    }

    function animateGanttChart(timeline) {
        const container = document.getElementById('gantt-container');
        container.innerHTML = ''; // clear

        if(!timeline || timeline.length === 0) {
            container.innerHTML = '<div class="placeholder-text">No timeline data generated.</div>';
            return;
        }

        const totalTime = timeline[timeline.length - 1].endTime;
        const track = document.createElement('div');
        track.className = 'gantt-track';
        container.appendChild(track);

        // Add timeline zero marker
        const startMarkerContainer = document.createElement('div');
        startMarkerContainer.style.position = 'absolute';
        startMarkerContainer.style.left = '16px'; // offset padding
        startMarkerContainer.style.bottom = '5px';
        startMarkerContainer.style.fontSize = '0.75rem';
        startMarkerContainer.style.color = 'var(--text-muted)';
        startMarkerContainer.innerText = '0';
        container.appendChild(startMarkerContainer);

        let delayAccumulator = 0;
        const animationSpeedPerUnit = 100; // ms per time unit

        timeline.forEach((event, index) => {
            const widthPercentage = (event.duration / totalTime) * 100;
            const block = document.createElement('div');
            block.className = `gantt-block ${event.type}`;
            
            // Text inside
            const spanId = document.createElement('span');
            spanId.className = 'pid';
            spanId.innerText = event.id;
            block.appendChild(spanId);

            // Set final target width as data attribute for animation trigger
            block.style.width = '0%';
            
            // Add time label at end of block
            const label = document.createElement('div');
            label.className = 'time-label';
            label.innerText = event.endTime;
            block.appendChild(label);

            track.appendChild(block);

            // Animate sequentially
            setTimeout(() => {
                block.style.width = `${widthPercentage}%`;
            }, delayAccumulator);

            delayAccumulator += (event.duration * animationSpeedPerUnit);
        });

    // Modal Logic for Details
    const modal = document.getElementById('details-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const wtCard = document.getElementById('wt-card');
    const tatCard = document.getElementById('tat-card');

    function openModal(type) {
        if (!latestSimulationData || !latestSimulationData.processes.length) {
            alert('Please run the simulation first.');
            return;
        }

        let html = '<ul class="details-list">';
        
        if (type === 'WT') {
            modalTitle.innerText = '> WAITING_TIME_DETAILS';
            latestSimulationData.processes.forEach(p => {
                // WT = TAT - BT
                html += `<li><span>Process ${p.id}</span> 
                             <span><span class="highlight">${p.turnaroundTime}</span> (TAT) - <span class="highlight">${p.burstTime}</span> (BT) = 
                             <span style="color: var(--neon-emerald)">${p.waitingTime}ms</span></span></li>`;
            });
        } else if (type === 'TAT') {
            modalTitle.innerText = '> TURNAROUND_TIME_DETAILS';
            latestSimulationData.processes.forEach(p => {
                // TAT = CT - AT
                html += `<li><span>Process ${p.id}</span> 
                             <span><span class="highlight">${p.completionTime}</span> (CT) - <span class="highlight">${p.arrivalTime}</span> (AT) = 
                             <span style="color: var(--neon-cyan)">${p.turnaroundTime}ms</span></span></li>`;
            });
        }
        
        html += '</ul>';
        modalBody.innerHTML = html;
        modal.classList.remove('hidden');
    }

    wtCard.addEventListener('click', () => openModal('WT'));
    tatCard.addEventListener('click', () => openModal('TAT'));
    closeModalBtn.addEventListener('click', () => modal.classList.add('hidden'));
    
    // Close modal if clicking outside
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.add('hidden');
    });
    }
});
