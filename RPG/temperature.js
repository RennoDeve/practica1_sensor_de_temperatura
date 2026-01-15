// temperature.js - Módulo para obtener datos del ESP8266

// ⚙️ CONFIGURACIÓN
// Cambia esta IP por la que te dio el monitor serial del ESP8266
const ESP8266_IP = "http://10.133.141.184"; // 👈 CAMBIAR AQUÍ
const SENSOR_ENDPOINT = `${ESP8266_IP}/sensor`;

// Tiempo de timeout para las peticiones (en milisegundos)
const FETCH_TIMEOUT = 5000;

/**
 * Obtiene los datos de temperatura y humedad del ESP8266
 * @returns {Promise<{temperature: number, humidity: number, timestamp: number}>}
 */
export async function getTemperatureData() {
  console.log("Obteniendo datos del sensor...");
  console.log("Endpoint:", SENSOR_ENDPOINT);
  
  try {
    // Crear una promesa con timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
    
    const response = await fetch(SENSOR_ENDPOINT, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "Accept": "application/json"
      }
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    console.log("Datos recibidos del sensor:");
    console.log("  Temperatura:", data.temperature, "°C");
    console.log("  Humedad:", data.humidity, "%");
    console.log("  Timestamp:", data.timestamp);
    
    return data;
    
  } catch (error) {
    console.error("Error al obtener datos del sensor:", error.message);
    
    if (error.name === 'AbortError') {
      console.error("Timeout: El ESP8266 no respondió a tiempo");
      throw new Error("Timeout al conectar con el sensor");
    } else if (error.message.includes("Failed to fetch")) {
      console.error("No se pudo conectar al ESP8266");
      console.error("Verifica:");s
      console.error("  1. ¿El ESP8266 está encendido?");
      console.error("  2. ¿Estás en la misma red WiFi?");
      console.error("  3. ¿La IP es correcta?", ESP8266_IP);
      throw new Error("No se pudo conectar al ESP8266");
    }
    
    throw error;
  }
}

/**
 * Aplica modificadores a las stats del personaje según la temperatura
 * @param {Object} baseStats - Stats base del personaje {strength, speed, endurance}
 * @param {number} temperature - Temperatura actual en °C
 * @returns {Object} - Stats modificadas con información del clima
 */
export function applyTemperatureModifiers(temperature) {
  console.log("\nAplicando modificadores de temperatura...");
  console.log("Temperatura:", temperature, "°C");
  
  //* Copiar stats base
  let modifier = "";
  let description = "";
  
  // FRÍO (0-15°C): Más resistencia, menos velocidad
  if (temperature < 15) {
    modifier = "CLIMA FRÍO";
    description = "El frío endurece tu cuerpo pero reduce tu agilidad";
    
    console.log("  Modo: FRÍO");
    console.log("  Resistencia +30%");
    console.log("  Velocidad -30%");
  }
  

  else if (temperature >= 16 && temperature <= 25) {
    modifier = "CLIMA TEMPLADO";
    description = "Condiciones ideales para el combate";
    
    console.log("  Modo: TEMPLADO");
    console.log("  Todas las stats +10%");
  }
  
  // 🔥 CALOR (26-35°C): Más velocidad, menos resistencia
  else if (temperature >= 26 && temperature <= 35) {
    modifier = "CLIMA CÁLIDO";
    description = "El calor aumenta tu velocidad pero te agota más rápido";
    
    console.log("  Modo: CÁLIDO");
    console.log("  Velocidad +30%");
    console.log("  Resistencia -30%");
  }
  
  // CALOR EXTREMO (>35°C): Mucha velocidad, muy poca resistencia
  else {
    modifier = "CALOR EXTREMO";
    description = "El calor sofocante te hace más ágil pero extremadamente frágil";
    
    console.log("  Modo: CALOR EXTREMO");
    console.log("  Velocidad +50%");
    console.log("  Resistencia -50%");
  }
  
  console.log("Modificador aplicado:", modifier);
  console.log("");
  
  return {
    modifier: modifier,
    description: description,
    temperature: temperature
  };
}

/**
 * Obtiene stats con modificadores de temperatura aplicados
 * @param {Object} baseStats - Stats base del personaje
 * @returns {Promise<Object>} - Stats modificadas con info del clima
 */
export async function getStatsWithTemperature() {
  try {
    const sensorData = await getTemperatureData();
    return applyTemperatureModifiers(sensorData.temperature);

  } catch (error) {
    console.warn("⚠️ No se pudieron obtener datos del sensor, usando stats base");
    return {
      stats: baseStats,
      modifier: "⚠️ SIN SENSOR",
      description: "No se pudo conectar al sensor de temperatura",
      originalStats: baseStats,
      temperature: null
    };
  }
}

//Obtner la temperatura
export async function getTemperature() {
  try {
    const sensorData = await getTemperatureData();//obtengo los datos recogidos del endpoint
    return sensorData.temperature;//devuelvo la temperatura
    
  } catch (error) {
    console.warn("⚠️ No se pudieron obtener datos del sensor, usando stats base");
    return {
      stats: baseStats,
      modifier: "⚠️ SIN SENSOR",
      description: "No se pudo conectar al sensor de temperatura",
      originalStats: baseStats,
      temperature: null
    };
  }
}

/**
 * Verificar si el ESP8266 está disponible
 * @returns {Promise<boolean>}
 */
export async function checkESP8266Connection() {
  try {
    const data = await getTemperatureData();
    console.log("✅ ESP8266 conectado correctamente");
    return true;
  } catch (error) {
    console.error("❌ ESP8266 no disponible:", error.message);
    return false;
  }
}