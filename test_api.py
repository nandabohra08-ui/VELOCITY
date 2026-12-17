
import requests

BASE_URL = "http://127.0.0.1:5000"

print("\n========== VELOCITY RENTAL API TESTING ==========\n")


# 1. Update payment status to Paid
response = requests.put(
    f"{BASE_URL}/api/rentals/1/payment",
    json={"payment_status": "Paid"}
)

print("PAYMENT UPDATE:", response.status_code, response.json())


# 2. Retrieve rental details
response = requests.get(
    f"{BASE_URL}/api/rentals/1"
)

print("\nFINAL RENTAL:", response.status_code, response.json())


# 3. Retrieve all rentals
response = requests.get(
    f"{BASE_URL}/api/rentals"
)

print("\nALL RENTALS:", response.status_code, response.json())


# 4. Test invalid payment status
response = requests.put(
    f"{BASE_URL}/api/rentals/1/payment",
    json={"payment_status": "Refunded"}
)

print("\nINVALID PAYMENT:", response.status_code, response.json())


# 5. Test invalid rental ID
response = requests.put(
    f"{BASE_URL}/api/rentals/999/payment",
    json={"payment_status": "Paid"}
)

print("\nINVALID RENTAL:", response.status_code, response.json())


print("\n========== TESTING COMPLETED ==========")
