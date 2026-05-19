from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Union

app = FastAPI(title="FCFS Scheduling Visualizer")

# Allow CORS for local testing with index.html
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ProcessInput(BaseModel):
    id: str
    arrivalTime: int
    burstTime: int

class ProcessOutput(BaseModel):
    id: str
    arrivalTime: int
    burstTime: int
    startTime: int
    completionTime: int
    turnaroundTime: int
    waitingTime: int

class TimelineEvent(BaseModel):
    type: str # 'process' or 'idle'
    id: Union[str, None]
    startTime: int
    endTime: int
    duration: int

class ScheduleResponse(BaseModel):
    processes: List[ProcessOutput]
    averageTurnaroundTime: float
    averageWaitingTime: float
    cpuUtilization: float
    ganttTimeline: List[TimelineEvent]

@app.post("/api/schedule/fcfs", response_model=ScheduleResponse)
def schedule_fcfs(processes: List[ProcessInput]):
    if not processes:
        return ScheduleResponse(
            processes=[],
            averageTurnaroundTime=0.0,
            averageWaitingTime=0.0,
            cpuUtilization=0.0,
            ganttTimeline=[]
        )

    # Sort processes by arrival time
    sorted_processes = sorted(processes, key=lambda x: x.arrivalTime)
    
    current_time = 0
    total_waiting_time = 0
    total_turnaround_time = 0
    total_idle_time = 0
    
    process_outputs = []
    timeline = []

    for p in sorted_processes:
        # Check for idle time
        if current_time < p.arrivalTime:
            idle_duration = p.arrivalTime - current_time
            timeline.append(TimelineEvent(
                type="idle",
                id="IDLE",
                startTime=current_time,
                endTime=p.arrivalTime,
                duration=idle_duration
            ))
            total_idle_time += idle_duration
            current_time = p.arrivalTime
        
        # Execute process
        start_time = current_time
        completion_time = current_time + p.burstTime
        turnaround_time = completion_time - p.arrivalTime
        waiting_time = turnaround_time - p.burstTime
        
        process_outputs.append(ProcessOutput(
            id=p.id,
            arrivalTime=p.arrivalTime,
            burstTime=p.burstTime,
            startTime=start_time,
            completionTime=completion_time,
            turnaroundTime=turnaround_time,
            waitingTime=waiting_time
        ))
        
        timeline.append(TimelineEvent(
            type="process",
            id=p.id,
            startTime=start_time,
            endTime=completion_time,
            duration=p.burstTime
        ))
        
        total_waiting_time += waiting_time
        total_turnaround_time += turnaround_time
        current_time = completion_time

    n = len(sorted_processes)
    avg_tat = total_turnaround_time / n if n > 0 else 0
    avg_wt = total_waiting_time / n if n > 0 else 0
    
    # cpu utilization = (total_time - total_idle_time) / total_time
    total_time = current_time
    # handle case where first process arrives after 0 leaving idle at start
    active_time = sum(p.burstTime for p in sorted_processes)
    cpu_util = (active_time / total_time) * 100 if total_time > 0 else 0.0

    return ScheduleResponse(
        processes=process_outputs,
        averageTurnaroundTime=round(avg_tat, 2),
        averageWaitingTime=round(avg_wt, 2),
        cpuUtilization=round(cpu_util, 2),
        ganttTimeline=timeline
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
