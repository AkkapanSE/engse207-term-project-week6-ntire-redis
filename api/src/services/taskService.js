// Business Logic Layer + Redis Caching (Cache-Aside Pattern)

const redis = require("../config/redis");
const taskRepository = require("../repositories/taskRepository");
const Task = require("../models/Task");

const CACHE_KEYS = {
    ALL_TASKS: "tasks:all",
    BY_ID: (id) => `tasks:${id}`,
    STATS: "tasks:stats"
};

class TaskService {

    // ---------------------------------------------------------
    // ⭐ GET ALL TASKS (CACHE HIT / MISS)
    // ---------------------------------------------------------
    async getAllTasks() {
        const key = CACHE_KEYS.ALL_TASKS;

        const cached = await redis.get(key);
        if (cached) {
            return { data: JSON.parse(cached), cache: "HIT" };
        }

        const tasks = await taskRepository.getAllTasks();

        await redis.set(key, JSON.stringify(tasks), { EX: 60 });

        return { data: tasks, cache: "MISS" };
    }

    // ---------------------------------------------------------
    // ⭐ GET TASK BY ID (CACHE HIT / MISS)
    // ---------------------------------------------------------
    async getTaskById(id) {
        const key = CACHE_KEYS.BY_ID(id);

        const cached = await redis.get(key);
        if (cached) {
            return { data: JSON.parse(cached), cache: "HIT" };
        }

        const task = await taskRepository.getTaskById(id);
        if (!task) return { data: null, cache: "MISS" };

        await redis.set(key, JSON.stringify(task), { EX: 60 });

        return { data: task, cache: "MISS" };
    }

    // ---------------------------------------------------------
    // ⭐ CREATE TASK (invalidate all caches)
    // ---------------------------------------------------------
    async createTask(data) {
        const validation = Task.validate(data);
        if (!validation.isValid) {
            const err = new Error(validation.errors.join(", "));
            err.statusCode = 400;
            throw err;
        }

        const task = await taskRepository.createTask(data);

        await redis.del(CACHE_KEYS.ALL_TASKS);
        await redis.del(CACHE_KEYS.STATS);

        return task;
    }

    // ---------------------------------------------------------
    // ⭐ UPDATE TASK
    // ---------------------------------------------------------
    async updateTask(id, data) {
        const existing = await taskRepository.getTaskById(id);
        if (!existing) {
            const err = new Error("Task not found");
            err.statusCode = 404;
            throw err;
        }

        const updated = await taskRepository.updateTask(id, data);

        await redis.del(CACHE_KEYS.ALL_TASKS);
        await redis.del(CACHE_KEYS.BY_ID(id));
        await redis.del(CACHE_KEYS.STATS);

        return updated;
    }

    // ---------------------------------------------------------
    // ⭐ DELETE TASK
    // ---------------------------------------------------------
    async deleteTask(id) {
        const existing = await taskRepository.getTaskById(id);
        if (!existing) {
            const err = new Error("Task not found");
            err.statusCode = 404;
            throw err;
        }

        const deleted = await taskRepository.deleteTask(id);

        await redis.del(CACHE_KEYS.ALL_TASKS);
        await redis.del(CACHE_KEYS.BY_ID(id));
        await redis.del(CACHE_KEYS.STATS);

        return deleted;
    }

    // ---------------------------------------------------------
    // ⭐ STATISTICS (CACHE 30s)
    // ---------------------------------------------------------
    async getStatistics() {
        const key = CACHE_KEYS.STATS;

        const cached = await redis.get(key);
        if (cached) {
            return { data: JSON.parse(cached), cache: "HIT" };
        }

        const counts = await taskRepository.countByStatus();
        const total = counts.TODO + counts.IN_PROGRESS + counts.DONE;

        const stats = {
            total,
            byStatus: counts,
            completionRate: total > 0 ? Math.round((counts.DONE / total) * 100) : 0
        };

        await redis.set(key, JSON.stringify(stats), { EX: 30 });

        return { data: stats, cache: "MISS" };
    }
}

module.exports = new TaskService();