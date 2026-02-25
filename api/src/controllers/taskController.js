const taskService = require("../services/taskService");

class TaskController {

    async getAllTasks(req, res, next) {
        try {
            const result = await taskService.getAllTasks();

            res.set("X-Cache-Status", result.cache);

            return res.json({
                success: true,
                data: result.data,
                count: result.data.length
            });

        } catch (err) { next(err); }
    }

    async getTaskById(req, res, next) {
        try {
            const id = parseInt(req.params.id);
            const result = await taskService.getTaskById(id);

            if (!result.data) {
                return res.status(404).json({
                    success: false,
                    message: "Task not found"
                });
            }

            res.set("X-Cache-Status", result.cache);

            return res.json({
                success: true,
                data: result.data
            });

        } catch (err) { next(err); }
    }

    async createTask(req, res, next) {
        try {
            const task = await taskService.createTask(req.body);

            return res.status(201).json({
                success: true,
                data: task
            });
        } catch (err) { next(err); }
    }

    async updateTask(req, res, next) {
        try {
            const id = parseInt(req.params.id);
            const updated = await taskService.updateTask(id, req.body);

            return res.json({
                success: true,
                data: updated
            });

        } catch (err) { next(err); }
    }

    async deleteTask(req, res, next) {
        try {
            const id = parseInt(req.params.id);
            await taskService.deleteTask(id);

            return res.json({
                success: true,
                message: "Task deleted successfully"
            });

        } catch (err) { next(err); }
    }

    async getStatistics(req, res, next) {
        try {
            const result = await taskService.getStatistics();

            res.set("X-Cache-Status", result.cache);

            return res.json({
                success: true,
                data: result.data
            });

        } catch (err) { next(err); }
    }
}

module.exports = new TaskController();