# Week 08 - Stability Testing

## 1. Objectives
- Verify Docker Compose configuration and service availability.
- Check connectivity between Sensor API, RabbitMQ, Monitor Worker, and PostgreSQL.
- Monitor the sensor simulator for HTTP 500/503 and runtime errors.
- Verify sensor readings are processed and threshold alerts are generated.

## 2. Test Results

| Test | Observed result | Status |
|---|---|---|
| Docker Compose configuration | Configuration validation completed without errors | PASS |
| Container status | All 6 containers are Up | PASS |
| PostgreSQL | Container reports healthy | PASS |
| RabbitMQ | Container reports healthy; diagnostic ping succeeded | PASS |
| Sensor API | GET /sensors returned 4 sensors | PASS |
| Sensor Simulator | No matching HTTP 500/503 or error logs during the 30-second retest | PASS |
| Monitor Worker | Readings saved and threshold alerts logged | PASS |
| RabbitMQ queue | sensor.readings showed 0 queued messages and 1 consumer | PASS |

## 3. Issues Observed
Earlier logs showed HTTP 503 responses from the sensor simulator while the API could not connect to RabbitMQ. The logs also reported a missing libgssapi_krb5.so.2 library.

During the subsequent checks, RabbitMQ responded successfully to its diagnostic ping, containers remained running, and no matching simulator or API errors appeared in the latest short monitoring window.

The underlying cause of the earlier errors has not been conclusively established.

## 4. Conclusion
The system passed the observed short-duration stability retest. Sensor API availability, simulator activity, worker processing, and RabbitMQ connectivity were verified using the recorded checks.

Long-duration stability and the root cause of the earlier RabbitMQ/native-library errors require further investigation if they recur.

## 5. Next Steps
- Perform final regression tests.
- Verify dashboard, sensor history, and alert management.
- Review Docker Compose configuration and service Dockerfiles.
- Prepare the final project report and demonstration.
