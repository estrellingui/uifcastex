// netlify/functions/process.js
// Función serverless para Netlify — proxy seguro a la API de Anthropic

exports.handler = async function(event) {
  // Solo POST
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json"
  };

  // Preflight CORS
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: "API key no configurada en el servidor" }) };
  }

  try {
    const { columns, documents } = JSON.parse(event.body);

    if (!columns || !columns.length) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Columnas no válidas" }) };
    }
    if (!documents || !documents.length) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Sin documentos adjuntos" }) };
    }

    // Construir el mensaje para Claude
    const content = [
      {
        type: "text",
        text: `Sos un experto en compliance inmobiliario argentino y planillas UIF (Unidad de Información Financiera).

Extraé la información de los documentos adjuntos y mapeala EXACTAMENTE a estas columnas:
${JSON.stringify(columns)}

REGLAS ESTRICTAS:
- Devolvé SOLO un JSON válido: array de objetos, una fila por parte interviniente.
- Usá exactamente los mismos nombres de columna dados.
- Si un dato no está en el documento: campo vacío "".
- Si es ambiguo o requiere verificación manual: escribí "Revisar".
- NUNCA inventes DNI, CUIT, montos ni fechas.
- Montos en pesos equivalentes → "Revisar" (requiere cotización oficial del día).
- Porcentaje con múltiples compradores solidarios → "Revisar".
- Rol: exactamente "Comprador" o "Vendedor".
- Tipo persona: exactamente "Humana" o "Jurídica".
- Es_PEP: "Sí" o "No" (vacío si no figura).
- Una fila por cada persona física o jurídica identificada como parte del contrato.`
      }
    ];

    for (const doc of documents) {
      if (doc.type === "pdf") {
        content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: doc.data } });
      } else if (doc.type === "image") {
        content.push({ type: "image", source: { type: "base64", media_type: doc.mediaType, data: doc.data } });
      } else if (doc.type === "text") {
        content.push({ type: "text", text: `\n\n--- DOCUMENTO: ${doc.name} ---\n${doc.text}` });
      }
    }

    content.push({ type: "text", text: "Devolvé ÚNICAMENTE el array JSON. Sin texto adicional ni bloques de código." });

    // Llamar a Anthropic
    const anthropicResp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: "claude-opus-4-5",
        max_tokens: 4000,
        messages: [{ role: "user", content }]
      })
    });

    if (!anthropicResp.ok) {
      const errData = await anthropicResp.json().catch(() => ({}));
      return {
        statusCode: anthropicResp.status,
        headers,
        body: JSON.stringify({ error: errData?.error?.message || `Error Anthropic: ${anthropicResp.status}` })
      };
    }

    const data = await anthropicResp.json();
    const rawText = data.content?.find(b => b.type === "text")?.text || "";

    // Parsear JSON de respuesta
    let rows;
    try {
      const clean = rawText.replace(/```json|```/g, "").trim();
      rows = JSON.parse(clean);
      if (!Array.isArray(rows)) throw new Error("No es un array");
    } catch {
      const match = rawText.match(/\[[\s\S]*\]/);
      if (match) {
        rows = JSON.parse(match[0]);
      } else {
        return { statusCode: 500, headers, body: JSON.stringify({ error: "No se pudo parsear la respuesta de la IA" }) };
      }
    }

    return { statusCode: 200, headers, body: JSON.stringify({ rows }) };

  } catch (err) {
    console.error("Error en function process:", err);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message || "Error interno" }) };
  }
};
