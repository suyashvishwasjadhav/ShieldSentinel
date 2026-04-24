#!/bin/bash

# Azure VM Setup Script for SecureWithAI
# This script installs Docker and Docker Compose on Ubuntu 22.04

set -e

echo "--- Starting Azure VM Setup ---"

# 1. Update System
sudo apt-get update
sudo apt-get upgrade -y

# 2. Install Prerequisites
sudo apt-get install -y \
    ca-certificates \
    curl \
    gnupg \
    lsb-release

# 3. Add Docker’s official GPG key
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# 4. Set up the repository
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu \
  $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# 5. Install Docker Engine
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# 6. Post-installation steps for Docker
sudo usermod -aG docker $USER

# 7. Install Docker Compose (v2)
sudo apt-get install -y docker-compose

# 8. Setup UFW Firewall
sudo ufw allow 22/tcp
sudo ufw allow 99/tcp
sudo ufw allow 9999/tcp
echo "y" | sudo ufw enable

echo "--- Setup Complete! ---"
echo "Please LOG OUT and LOG BACK IN to apply Docker group changes."
echo "You can then run: docker compose version"
