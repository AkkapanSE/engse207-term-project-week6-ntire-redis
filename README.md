# นาย เอกพันธ์ ทศทิศรังสรรค์ sec2 67543210050-0
## Testing & Monitoring
### 5.1 ทดสอบ Load Balancing
`` echo "=== Testing Load Balancing (Round-Robin) ==="
for i in $(seq 1 6); do
    RESPONSE=$(curl -s http://localhost/api/health | grep -o '"instanceId":"[^"]*"')
    echo "Request $i: $RESPONSE"
    sleep 0.5
done  ``
![alt text](image.png)

### 5.2 ทดสอบ Redis Caching
`` echo "=== Testing Redis Cache ==="

# Request 1 — CACHE MISS (ไปดึงจาก DB)
echo "--- Request 1 (expect MISS) ---"
curl -s http://localhost/api/tasks | python3 -m json.tool | head -5
echo ""

# Request 2 — CACHE HIT (ได้จาก Redis)
echo "--- Request 2 (expect HIT) ---"
curl -s http://localhost/api/tasks | python3 -m json.tool | head -5
echo ""

# ดู Cache Stats
echo "--- Cache Stats ---"
curl -s http://localhost/api/health | python3 -m json.tool ``

![alt text](image-1.png)

### 5.3 ทดสอบ Redis Caching
`` # สร้าง Task ใหม่ (จะ invalidate cache)
curl -s -X POST http://localhost/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test Cache Invalidation","priority":"HIGH"}' | python3 -m json.tool

# Request ถัดไปควรเป็น MISS (cache ถูก invalidate)
# จากนั้นเป็น HIT
curl -s http://localhost/api/health | python3 -m json.tool  ``

![alt text](image-2.png)

### 5.4 Load Testing (Simple)
`` echo "=== Load Test: 100 requests ==="
START=$(date +%s%N)
for i in $(seq 1 100); do
    curl -s -o /dev/null http://localhost/api/tasks
done
END=$(date +%s%N)
DURATION=$(( (END - START) / 1000000 ))
echo "100 requests completed in ${DURATION}ms"
echo "Average: $((DURATION / 100))ms per request" ``

![alt text](image-3.png)

### 5.5 Redis Keys
` docker exec taskboard-redis redis-cli KEYS "tasks:*" ` 
![alt text](image-4.png)

` docker exec taskboard-redis redis-cli GET "tasks:all" ` 
![alt text](image-5.png)


` docker exec taskboard-redis redis-cli INFO stats | grep -E "keyspace|hit|miss" ` 
![alt text](image-6.png)

## Challenge
###  เปลี่ยน Load Balancing เป็น Least Connections (default.conf)
![alt text](image-7.png)


## เพิ่ม Cache สำหรับ GET /tasks/:id (taskService.js)
![alt text](image-8.png)
![alt text](image-9.png)


##  เพิ่ม X-Cache-Status Header (taskController.js) (server.js)
![alt text](image-10.png)
![alt text](image-11.png)


## เริ่มระบบใหม่
![alt text](image-12.png)
![alt text](image-13.png)
![alt text](image-14.png)

## ทดสอบ Least Connections Load Balancing
` for i in {1..30}; do curl -s -I http://localhost/api/tasks | grep X-Served-By; done `
![alt text](image-15.png)

## ทดสอบ Redis Cache และ X-Cache 
`curl -i http://localhost/api/tasks/1 `
![alt text](image-16.png)
![alt text](image-17.png)
