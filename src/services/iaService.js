import { listarRoupas } from "./clothesService"; 

const OPENAI_API_KEY = "secret";

function extrairValorPorChaveIA(texto, chave) {
  if (!texto || !chave) return "";
  const chaveBusca = chave.endsWith(":") ? chave : `${chave}:`;
  for (const linha of texto.split("\n")) {
    const linhaTrim = linha.trim();
    if (linhaTrim.toUpperCase().startsWith(chaveBusca.toUpperCase())) {
      return linhaTrim.split(":", 2)[1]?.trim() || "";
    }
  }
  return "";
}

export async function urlParaBase64(imageUrl) {
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();

    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result.split(",")[1]); 
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    console.error("Erro ao converter imagem para Base64:", err);
    return null;
  }
}

function filtrarRoupasInteligente(roupas, { temperatura, local_evento, data_hora_evento }) {
  if (!Array.isArray(roupas)) return [];

  const hora = new Date(data_hora_evento).getHours();
  const ehNoite = hora >= 18 || hora < 6;

  const tecidosLeves = ["algodão", "viscose", "linho", "malha", "seda"];
  const tecidosMedios = ["jeans", "sarja", "crepe", "tricoline"];
  const tecidosPesados = ["lã", "veludo", "couro", "moletom"];

  return roupas
    .map((roupa) => {
      const {
        id,
        usuario_id,
        foto_uri,
        data_criacao,
        recusada,
        usos,
        ...limpa
      } = roupa;

      const tecido = (roupa.tecido || "").toLowerCase();
      const estacao = (roupa.estacao_ideal || "").toLowerCase();
      const ocasiao = (roupa.ocasiao_especifica || "").toLowerCase();

      let score = 0;

      if (temperatura <= 15 && tecidosPesados.some((t) => tecido.includes(t))) score += 3;
      else if (temperatura > 15 && temperatura < 25 && tecidosMedios.some((t) => tecido.includes(t))) score += 3;
      else if (temperatura >= 25 && tecidosLeves.some((t) => tecido.includes(t))) score += 3;

      if (
        (temperatura > 25 && estacao.includes("verão")) ||
        (temperatura < 18 && estacao.includes("inverno"))
      )
        score += 2;

      if (
        /praia|parque|externo|ar livre/i.test(local_evento) &&
        tecidosLeves.some((t) => tecido.includes(t))
      )
        score += 2;

      if (ehNoite && /festa|social|balada/i.test(ocasiao)) score += 2;

      return { ...limpa, _score: score };
    })
    .filter((r) => r._score > 0) 
    .sort((a, b) => b._score - a._score) 
    .slice(0, 15); 
}

export async function sugerirLookIA({
  genero,
  idade,
  biotipo,
  temperatura,
  local_evento,
  data_hora_evento,
  prompt_usuario,
  quer_ousadia,
}) {
  try {
    const roupas_disponiveis = await listarRoupas();
    if (!roupas_disponiveis || roupas_disponiveis.length === 0) {
      throw new Error("Nenhuma roupa cadastrada para este usuário.");
    }

    const roupasFiltradas = filtrarRoupasInteligente(roupas_disponiveis, {
      temperatura,
      local_evento,
      data_hora_evento,
    });

    if (roupasFiltradas.length === 0) {
      throw new Error("Nenhuma roupa adequada encontrada para o contexto informado.");
    }

    const contexto = prompt_usuario.toLowerCase();
    let contexto_identificado = "casual";
    if (/(trabalho|escritório|reunião|formal)/.test(contexto))
      contexto_identificado = "trabalho";
    else if (/(festa|balada|casamento|evento social)/.test(contexto))
      contexto_identificado = "social";

    const regras = [
      "PRIORIDADE MÁXIMA: É PROIBIDO inventar roupas. Use SOMENTE as peças da lista 'ROUPAS DISPONÍVEIS'.",
      "O look deve ser completo, incluindo partes de cima, de baixo (ou peça única) e sapatos.",
      `PRIORIDADE ALTA: Considere o tecido da peça. A temperatura é ${temperatura}°C.`,
    ];

    if (contexto_identificado === "trabalho") {
      regras.push(
        "PRIORIDADE ALTA: A adequação profissional é mais importante que o conforto térmico.",
        "Para este contexto, NUNCA sugira sapatos abertos."
      );
    } else if (contexto_identificado === "social") {
      regras.push(
        "Para eventos sociais, sugira peças elegantes e NUNCA sugira chinelos ou calçados informais."
      );
    }

    regras.push(
      quer_ousadia
        ? "O usuário pediu um look ousado e criativo."
        : "O usuário prefere um look mais clássico e seguro."
    );

    const instrucoesFormato = `
REGRAS DE FORMATAÇÃO:
1. A resposta deve ser CURTA e DIRETA no formato:
   "Para esta ocasião, sugiro usar [peça 1], [peça 2] e [peça 3]."
2. Após a sugestão, inclua:
   #IMAGEM_PROMPT: <descrição muito detalhada em inglês da roupa com base no que foi descrito>
   #PEÇAS: <IDs das peças>
`;

    const promptFinal = `
Você é um consultor de moda que deve montar um look completo usando APENAS as roupas listadas abaixo.

INFORMAÇÕES DO USUÁRIO:
- Gênero: ${genero}
- Idade: ${idade}
- Biotipo: ${biotipo}
- Local: ${local_evento}
- Temperatura: ${temperatura}°C
- Ocasião: ${prompt_usuario}

ROUPAS DISPONÍVEIS (pré-filtradas):
${JSON.stringify(roupasFiltradas, null, 2)}

REGRAS:
- ${regras.join("\n- ")}

${instrucoesFormato}
`;

    const chatResp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: promptFinal }],
        temperature: 0.7,
      }),
    });

    const chatData = await chatResp.json();
    console.log(chatData)
    const textoIA = chatData.choices?.[0]?.message?.content?.trim();
    if (!textoIA) throw new Error("A IA não retornou uma sugestão.");

    const promptImagem = extrairValorPorChaveIA(textoIA, "#IMAGEM_PROMPT");

    if (!promptImagem) {
      return {
        erro: false,
        mensagem: "Sugestão criada, mas sem descrição de imagem.",
        sugestao_texto: textoIA,
        imagem_url: null,
      };
    }

    const promptImagemFinal = `
3D fashion avatar, minimalist gray mannequin with a ${biotipo} and ${genero} body shape, faceless and hairless, against a pure white background. 
Full body shot, studio lighting. Wearing this exact outfit: ${promptImagem}.
`;

    const imgResp = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "dall-e-3",
        prompt: promptImagemFinal,
        n: 1,
        size: "1024x1024",
      }),
    });

    const imgData = await imgResp.json();

    if (!imgResp.ok) {
      console.error("Erro ao gerar imagem:", imgData);
      throw new Error(imgData.error?.message || "Erro desconhecido ao gerar imagem.");
    }

    const imageUrl = imgData.data?.[0]?.url;
    console.log("URL da imagem:", imageUrl);

    const base64 = await urlParaBase64(imageUrl);

    return {
      erro: false,
      mensagem: "Look gerado com sucesso!",
      sugestao_texto: textoIA,
      imagem_url: base64,
    };
  } catch (e) {
    console.error("Erro ao gerar look:", e);
    return { erro: true, mensagem: e.message };
  }
}

function asDataUrl(imagemBase64) {
  return `data:image/jpeg;base64,${imagemBase64}`;
}

export async function analisarRoupaVisual(imagemBase64) {
  if (!imagemBase64 || typeof imagemBase64 !== "string")
    return { ok: false, erro: "imagem_base64 obrigatória." };

  const dataUrl = asDataUrl(imagemBase64);

  const prompt = `
Analise a peça de roupa na imagem e responda SOMENTE com um objeto JSON.
Os campos devem ser EXATAMENTE estes:
'nome', 'categoria', 'subtipo', 'cor', 'contextos', 'tecido', 'estacao_ideal', 
'ocasiao_especifica', 'genero_uso', 'faixa_etaria_uso', 'marca', 'detalhes'.

REGRAS IMPORTANTES:
- Para 'cor', retorne uma LISTA de strings com as cores principais (ex: ["Preto", "Branco"]).
- Para 'contextos', retorne uma LISTA de strings com os contextos de uso (ex: ["Trabalho", "Casual"]).
- Para 'detalhes', descreva a peça (mangas, gola, estampa, etc.).
- NENHUM campo pode ser nulo. Se não souber, preencha com um valor padrão:
  - Texto → "Não identificado"
  - Lista → []
`;

  try {
    const resposta = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: dataUrl } },
            ],
          },
        ],
        max_tokens: 800,
        response_format: { type: "json_object" },
      }),
    });

    const data = await resposta.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return { ok: false, erro: "Sem resposta da IA." };

    let objIA;
    try {
      objIA = JSON.parse(content);
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      if (!match)
        return { ok: false, erro: "A resposta da IA não continha JSON válido." };
      objIA = JSON.parse(match[0]);
    }

    const camposTabela = [
      "nome",
      "categoria",
      "subtipo",
      "cor",
      "contextos",
      "tecido",
      "estacao_ideal",
      "ocasiao_especifica",
      "genero_uso",
      "faixa_etaria_uso",
      "marca",
      "detalhes",
    ];

    const atributosFinais = {};

    for (const campo of camposTabela) {
      let valor = objIA[campo];

      if (["cor", "contextos"].includes(campo)) {
        atributosFinais[campo] = Array.isArray(valor) ? valor : [];
        continue;
      }

      if (valor == null || (typeof valor === "string" && valor.trim() === "")) {
        atributosFinais[campo] = "Não especificado";
      } else {
        atributosFinais[campo] = valor;
      }
    }

    return { ok: true, atributos: atributosFinais };
  } catch (e) {
    console.error("Erro ao analisar roupa visual:", e);
    return { ok: false, erro: e.message };
  }
}