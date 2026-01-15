#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <DHT.h>
#include <LittleFS.h>

// ===== CONFIGURACIÓN WIFI =====
/*const char* ssid = "TecAlumnos";
const char* password = "Tec#48rrDA1";
const char* ssid = "INFINITUMADAE";
const char* password = "RyYFcXMw3q";*/
// ===== CONFIGURACIÓN WIFI =====
const char* ssid = "POCOX4Pro5G";
const char* password = "nosecalculo";

// ===== CONFIGURACIÓN DHT11 =====
#define DHTPIN D4        // Pin donde está conectado el DHT11 (GPIO2)
#define DHTTYPE DHT11    // Tipo de sensor
DHT dht(DHTPIN, DHTTYPE);

// ===== SERVIDOR WEB =====
ESP8266WebServer server(80);

// ===== VARIABLES =====
float temperature = 0.0;
float humidity = 0.0;
unsigned long lastSensorRead = 0;
const int SENSOR_INTERVAL = 2000;  // Leer sensor cada 2 segundos

// ===== FUNCIÓN PARA LEER DHT11 =====
void readDHT() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  
  // Verificar si las lecturas son válidas
  if (isnan(h) || isnan(t)) {
    Serial.println("❌ Error al leer del sensor DHT11");
    return;
  }
  
  humidity = h;
  temperature = t;
  
  Serial.print("🌡️ Temperatura: ");
  Serial.print(temperature);
  Serial.print("°C | 💧 Humedad: ");
  Serial.print(humidity);
  Serial.println("%");
}

// ===== MANEJADORES HTTP =====

// Servir el archivo HTML desde LittleFS
void handleRoot() {
  File file = LittleFS.open("/index.html", "r");
  if (!file) {
    server.send(404, "text/plain", "Archivo no encontrado");
    return;
  }
  server.streamFile(file, "text/html");
  file.close();
}

// API: Obtener datos de temperatura y humedad en JSON
void handleSensorData() {
  String json = "{";
  json += "\"temperature\":" + String(temperature, 1) + ",";
  json += "\"humidity\":" + String(humidity, 1) + ",";
  json += "\"timestamp\":" + String(millis());
  json += "}";
  
  // Habilitar CORS para que tu juego pueda acceder desde otro puerto
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
  
  server.send(200, "application/json", json);
}

// Manejar OPTIONS para CORS
void handleOptions() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
  server.send(204);
}

// ===== SETUP =====
void setup() {
  Serial.begin(115200);
  delay(100);
  Serial.println("\n\n========================================");
  Serial.println("🎮 ESP8266 - Control de Temperatura");
  Serial.println("========================================\n");
  
  // Inicializar sistema de archivos
  Serial.print("📁 Montando LittleFS... ");
  if (!LittleFS.begin()) {
    Serial.println("❌ Error al montar LittleFS");
    Serial.println("⚠️ Ejecuta: pio run -t uploadfs");
    return;
  }
  Serial.println("✅ OK");
  
  // Inicializar DHT11
  Serial.print("🌡️ Inicializando DHT11... ");
  dht.begin();
  Serial.println("✅ OK");
  
  // Conectar WiFi
  Serial.print("\nConectando a WiFi");
  WiFi.begin(ssid, password);
  WiFi.mode(WIFI_STA);
  
  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println(" ✅ Conectado!");
    Serial.print("📍 IP Address: ");
    Serial.println(WiFi.localIP());
    Serial.print("🌐 Accede desde: http://");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n❌ No se pudo conectar al WiFi");
    return;
  }
  
  // Configurar rutas del servidor
  server.on("/", HTTP_GET, handleRoot);
  server.on("/sensor", HTTP_GET, handleSensorData);
  server.on("/sensor", HTTP_OPTIONS, handleOptions);
  
  // Iniciar servidor
  server.begin();
  Serial.println("\n✅ Servidor web iniciado");
  Serial.println("========================================\n");
  
  // Primera lectura del sensor
  readDHT();
}

// ===== LOOP =====
void loop() {
  server.handleClient();
  
  // Leer sensor periódicamente
  if (millis() - lastSensorRead >= SENSOR_INTERVAL) {
    lastSensorRead = millis();
    readDHT();
  }
}