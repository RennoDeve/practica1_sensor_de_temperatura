import { API_KEY } from "./config.js";

export async function interpretarPersonajeConGemini(descripcion, temperatura) {
  console.log("Iniciando interpretación del personaje...");
  console.log("Descripción recibida:", descripcion);
  
  const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
  
  console.log("URL de la API:", url.replace(API_KEY, "***API_KEY***"));

  // Prompt simplificado y más directo
  const prompt = 'Basado en esta descripcion: '+descripcion+' Y en este dato de temperatura: '+temperatura+
                  ` Genera un array con tres numeros 
                  enteros entre 1-20. El orden siempre sera [fuerza, velocidad, resistencia]
                  Aplica estas modificaciones a los stats que interpretes, Si la temperatura es:
                  0-15°C: Resistencia+30% && velocidad-30%
                  16-25°C: Todos los stats +10%
                  26-35°C: Resistencia-30% && velocidad+30%
                  >35°C: Resistencia-50% && velocidad+50%
                  ,Recuerda que tu respuesta deben ser los tres numeros, nada mas, 
                  Formato exacto de respuesta:
                  [12, 8, 10]`;

  const body = {
    contents: [
      {
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 1500,
      topP: 0.9,
      topK: 20,
      // Desactivar el modo de pensamiento si existe
      stopSequences: ["\n\n"]
    }
  };

  console.log("Body de la petición:", JSON.stringify(body, null, 2));

  try {
    console.log("Enviando petición a Gemini...");
    
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    console.log("Status de respuesta:", response.status, response.statusText);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("Error completo de la API:", JSON.stringify(errorData, null, 2));
      throw new Error(errorData.error?.message || `Error ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    console.log("Respuesta completa de Gemini:", JSON.stringify(data, null, 2));

    // Extraer texto de la respuesta con logs detallados
    let textoRespuesta = "";
    
    try {
      // Verificar estructura de la respuesta
      console.log("Verificando estructura...");
      console.log("  - candidates existe:", !!data.candidates);
      console.log("  - candidates[0] existe:", !!data.candidates?.[0]);
      console.log("  - content existe:", !!data.candidates?.[0]?.content);
      console.log("  - parts existe:", !!data.candidates?.[0]?.content?.parts);
      console.log("  - parts[0] existe:", !!data.candidates?.[0]?.content?.parts?.[0]);
      
      textoRespuesta = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
      
      if (!textoRespuesta) {
        console.warn("No se encontró texto en la respuesta");
        console.log("Estructura completa de candidates:", JSON.stringify(data.candidates, null, 2));
      }
    } catch (e) {
      console.error("Error al extraer texto:", e);
      console.log("Datos disponibles:", JSON.stringify(data, null, 2));
    }

    console.log("Texto extraído:", textoRespuesta);
    console.log("Longitud del texto:", textoRespuesta.length);

    // Intentar múltiples métodos de parseo
    let valores = null;

    // Método 1: Parseo directo
    console.log("Método 1: Intentando parseo directo...");
    try {
      valores = JSON.parse(textoRespuesta);
      console.log("Parseo directo exitoso:", valores);
    } catch (e) {
      console.log("Parseo directo falló:", e.message);
      
      // Método 2: Limpiar markdown si existe
      console.log("🔧 Método 2: Limpiando markdown...");
      let textoLimpio = textoRespuesta
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();
      
      console.log("Texto después de limpiar markdown:", textoLimpio);
      
      try {
        valores = JSON.parse(textoLimpio);
        console.log("Parseo después de limpiar markdown exitoso:", valores);
      } catch (e2) {
        console.log("Parseo con texto limpio falló:", e2.message);
        
        // Método 3: Buscar array con regex
        console.log("🔧 Método 3: Buscando array con regex...");
        const arrayMatch = textoLimpio.match(/\[\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\]/);
        
        if (arrayMatch) {
          console.log("Array encontrado con regex:", arrayMatch[0]);
          try {
            valores = JSON.parse(arrayMatch[0]);
            console.log("Parseo de regex exitoso:", valores);
          } catch (e3) {
            console.error("Error al parsear array extraído:", e3);
          }
        } else {
          console.log("No se encontró patrón de array");
          
          // Método 4: Extraer números manualmente
          console.log("🔧 Método 4: Extrayendo números manualmente...");
          const numeros = textoLimpio.match(/\d+/g);
          console.log("Números encontrados:", numeros);
          
          if (numeros && numeros.length >= 3) {
            valores = numeros.slice(0, 3).map(n => parseInt(n));
            console.log("Valores extraídos manualmente:", valores);
          }
        }
      }
    }

    // Validar resultado
    console.log("Validando valores finales...");
    console.log("  - Es array:", Array.isArray(valores));
    console.log("  - Longitud:", valores?.length);
    console.log("  - Valores:", valores);

    if (!Array.isArray(valores) || valores.length < 3) {
      console.error("Array inválido. Respuesta original:", textoRespuesta);
      throw new Error("No se pudo extraer un array válido de la respuesta del modelo");
    }

    // Limitar y limpiar valores
    const [strength, speed, endurance] = valores.slice(0, 3).map(v => {
      const num = parseInt(v);
      const limitado = Math.max(1, Math.min(20, isNaN(num) ? 10 : num));
      console.log(`  Convirtiendo ${v} -> ${num} -> ${limitado}`);
      return limitado;
    });

    const resultado = { strength, speed, endurance };
    const suma = strength + speed + endurance;
    
    console.log("✨ Estadísticas generadas:");
    console.log("  - Fuerza:", strength);
    console.log("  - Velocidad:", speed);
    console.log("  - Resistencia:", endurance);
    console.log("  - Suma total:", suma);
    
    if (suma < 25 || suma > 35) {
      console.warn(`Suma fuera de rango esperado (25-35): ${suma}`);
    }

    return resultado;

  } catch (error) {
    console.error("Error general capturado:", error);
    console.error("Stack trace:", error.stack);

    // Mensajes específicos según el tipo de error
    if (error.message.includes("overloaded") || error.message.includes("503")) {
      console.error("El modelo está sobrecargado");
      alert("⚠️ El modelo de IA está temporalmente sobrecargado. Intenta de nuevo en unos segundos.");
    } else if (error.message.includes("API key")) {
      console.error("Problema con la API key");
      alert("⚠️ Error con la clave de API. Verifica tu configuración.");
    } else if (error.message.includes("Failed to fetch")) {
      console.error("Error de red");
      alert("⚠️ Error de conexión. Verifica tu internet.");
    }

    // Retornar valores por defecto
    console.log("🔄 Retornando valores por defecto");
    return {
      strength: 10,
      speed: 10,
      endurance: 10
    };
  }
}