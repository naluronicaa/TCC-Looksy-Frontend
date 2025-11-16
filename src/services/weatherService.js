import axios from 'axios';

export const getWeatherByCoords = async (lat, lon) => {
  try {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
    const response = await axios.get(weatherUrl);

    const weather = response.data?.current_weather;
    if (!weather) {
      //console.warn("Nenhum dado de clima retornado.");
      return null;
    }

    const temperatura = weather.temperature ?? null;
    const hora = weather.time ?? null;

    const apiKey = "secret";
    const geoUrl = `https://geocode.maps.co/reverse?lat=${lat}&lon=${lon}&api_key=${apiKey}`;
    
    const geoResponse = await axios.get(geoUrl);
    const cidade = geoResponse.data?.address?.city ||
                   geoResponse.data?.address?.town ||
                   geoResponse.data?.address?.village ||
                   "Local desconhecido";

    return {
      city_name: cidade,
      temperature: temperatura,
      time: hora,
      url: weatherUrl,
    };
  } catch (error) {
    //console.error("Erro ao obter dados de clima:", error.message);
    throw new Error(error);
  }
};

export const getFutureTemperature = async (lat, lon, dataHora) => {
  try {
    const data = dataHora.toISOString().split("T")[0];
    const url = "https://api.open-meteo.com/v1/forecast";
    const params = {
      latitude: lat,
      longitude: lon,
      hourly: "temperature_2m",
      start_date: data,
      end_date: data,
      timezone: "auto",
    };

    const response = await axios.get(url, { params });
    const { hourly } = response.data;

    if (!hourly?.time || !hourly?.temperature_2m) {
      return { temperatura_mais_proxima: 25 };
    }

    const alvo = dataHora.getTime();
    let closestIndex = 0;
    let menorDif = Infinity;

    hourly.time.forEach((t, i) => {
      const tApi = new Date(t).getTime();
      const dif = Math.abs(tApi - alvo);
      if (dif < menorDif) {
        menorDif = dif;
        closestIndex = i;
      }
    });

    const horaMaisProxima = hourly.time[closestIndex];
    const temperaturaMaisProxima = hourly.temperature_2m[closestIndex];

    return {
      latitude: lat,
      longitude: lon,
      data,
      horario_consulta: dataHora.toISOString(),
      horario_mais_proximo: horaMaisProxima,
      temperatura_mais_proxima: temperaturaMaisProxima,
      lista_horaria: hourly.time.map((t, i) => ({
        hora: t,
        temperatura: hourly.temperature_2m[i],
      })),
    };
  } catch (error) {
    const reason = error?.response?.data?.reason || "";

    if (reason.includes("out of allowed range")) {
      return { temperatura_mais_proxima: 25 };
    }

    return { temperatura_mais_proxima: 25 };
  }
};
