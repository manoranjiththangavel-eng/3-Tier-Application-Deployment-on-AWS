# 🚀 3-Tier Application Deployment on AWS (EC2 + Nginx + Node.js + RDS + ALB + ASG)

## 📌 Overview

This project demonstrates a **3-tier architecture deployment** on AWS using:

* **Frontend** → Static HTML (served via Nginx)
* **Backend** → Node.js (Express API)
* **Database** → Amazon RDS (MySQL)
* **Infrastructure** → EC2, Application Load Balancer (ALB), Auto Scaling Group (ASG)

---

## 🧱 Architecture

```
User (Browser)
     ↓
Application Load Balancer (ALB)
     ↓
EC2 Instances (Auto Scaling Group)
     ├── Nginx (Frontend + Reverse Proxy)
     └── Node.js (Backend API)
     ↓
Amazon RDS (MySQL Database)
```

---

## ⚙️ Technologies Used

* AWS EC2 (Ubuntu)
* AWS RDS (MySQL)
* AWS ALB (Application Load Balancer)
* AWS ASG (Auto Scaling Group)
* Nginx (Reverse Proxy & Static Hosting)
* Node.js (Express)
* PM2 (Process Manager)

---

## 🛠️ Setup Steps

### 1️⃣ EC2 Instance Setup


sudo apt update
sudo apt install -y nginx
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
```

---

### 2️⃣ Application Setup


cd /home/ubuntu/app/backend
npm install


Create `.env`:

```
DB_HOST=<RDS-ENDPOINT>
DB_USER=admin
DB_PASS=<password>
DB_NAME=<db-name>
DB_PORT=3306
```

---

### 3️⃣ Start Backend


pm2 start server.js
pm2 save
pm2 startup
pm2 list 

---

### 4️⃣ Install Nginx

sudo apt install nginx -y

### 4️⃣ Configure Nginx

Edit:

```
/etc/nginx/sites-available/default
```

```nginx
server {
    listen 80;
    server_name _;

    root /home/ubuntu/app/backend/public;
    index index.html;

    location / {
        try_files $uri /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:3000/api/;
    }
}
```

sudo systemctl restart nginx
```

---

## 🔐 Security Group Configuration

### ALB Security Group

* Port 80 → `0.0.0.0/0`

### EC2 Security Group

* Port 80 → ALB Security Group
* Port 22 → Your IP

### RDS Security Group

* Port 3306 → EC2 Security Group

---

## ⚖️ Load Balancer Setup

* Type: Application Load Balancer
* Listener: HTTP (80)
* Target Group:

  * Protocol: HTTP
  * Port: 80
  * Health Check Path: `/`

---

## 📈 Auto Scaling Setup

* Launch Template:

  * Uses AMI of configured EC2
  * Security Group: EC2 SG
  * Includes User Data script

### 🧾 User Data Script


#!/bin/bash

sudo -u ubuntu bash << 'EOF'

cd /home/ubuntu/app/backend

npm install -g pm2

pm2 start server.js
pm2 save
pm2 startup systemd -u ubuntu --hp /home/ubuntu

EOF
```

---

## 🔁 Deployment Flow

1. User hits ALB DNS
2. ALB routes traffic to EC2 instances
3. Nginx serves frontend
4. `/api` requests forwarded to Node.js
5. Node.js communicates with RDS

---

## 🧪 Testing

* Access application:

```
http://<ALB-DNS>
```

* Check backend:

```
http://<ALB-DNS>/api/users/list
```

---

## ⚠️ Common Issues & Fixes

| Issue            | Cause            | Fix                      |
| ---------------- | ---------------- | ------------------------ |
| 502 Bad Gateway  | Node not running | Use PM2 + User Data      |
| Unhealthy Target | SG / AZ mismatch | Fix SG rules & enable AZ |
| 500 Error        | Permission issue | Fix folder permissions   |
| CORS issue       | Direct API calls | Use Nginx proxy          |

---

## 🎯 Key Learnings

* Use **Nginx as reverse proxy**
* Secure DB with **SG-to-SG communication**
* Automate instance setup using **User Data**
* Ensure **stateless EC2 for ASG**
* ALB requires correct **AZ + health checks**

## 📄 License

This project is for learning and demonstration purposes.
