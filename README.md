# Web-Based FCFS Process Scheduling Visualizer

A complete First-Come, First-Served operating system scheduling algorithm visualization tool with a decoupled backend and beautiful, modern OS-themed frontend.

## How to Run

### 1. Backend (FastAPI Python)
Make sure you have Python installed. Then install the dependencies:
```bash
pip install fastapi uvicorn pydantic
```

Run the API Server:
```bash
python main.py
```
This will start the backend on `http://localhost:8000`.

### 2. Frontend (HTML/JS/CSS)
Simply open the `index.html` file in any modern web browser. No frontend frameworks or build steps are required. 
It relies on the Fetch API to talk to `localhost:8000/api/schedule/fcfs`.

## Features
- **Accurate CPU Idling**: Handles gaps where the CPU is idle waiting for the next process to arrive.
- **Dynamic Gantt Chart**: Animates execution from left to right as if simulating clock cycles.
- **Metrics Dashboard**: Computes Turnaround Time, Waiting Time, and CPU Utilization.
- **Control Center Theme**: Neon Cyberpunk / "Control Center" aesthetic optimized for a clean OS simulation experience.
