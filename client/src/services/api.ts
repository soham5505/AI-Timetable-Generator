import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const apiClient = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

export const api = {
    // Timetables
    generateTimetable: async (clearExisting = false) => {
        const response = await apiClient.post('/generate', { clearExisting });
        return response.data;
    },
    moveTimetable: async (id: number, timeSlotId: number) => {
        const response = await apiClient.put(`/timetables/${id}/move`, { timeSlotId });
        return response.data;
    },
    getTimetables: async () => {
        const response = await apiClient.get('/timetables');
        return response.data;
    },
    getTimeSlots: async () => {
        const response = await apiClient.get('/timeslots');
        return response.data;
    },

    // Dashboards
    getTeachers: async () => {
        const response = await apiClient.get('/teachers');
        return response.data;
    },
    getSubjects: async () => {
        const response = await apiClient.get('/subjects');
        return response.data;
    },
    getAssignments: async () => {
        const response = await apiClient.get('/teaching-assignments');
        return response.data;
    },
};

export default api;
