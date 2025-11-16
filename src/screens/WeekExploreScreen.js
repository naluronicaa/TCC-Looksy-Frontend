import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  FlatList,
  Switch,
} from 'react-native';
import * as Location from 'expo-location';
import BottomNavBar from '../components/navigation-bar/NavBar';
import styles from '../styles/week-styles';
import { useUsuario } from '../contexts/UserContext';
import { sugerirLookIA } from '../services/iaService';
import { cadastrarLook } from '../services/looksService';
import { getFutureTemperature } from '../services/weatherService';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';

const zero2 = (n) => String(n).padStart(2, '0');

const formatDateOnly = (dateObj) => {
  try {
    const y = dateObj.getFullYear();
    const m = zero2(dateObj.getMonth() + 1);
    const d = zero2(dateObj.getDate());
    return `${y}-${m}-${d}`;
  } catch {
    return null;
  }
};

const formatDateDisplay = (dateObj) => {
  try {
    const d = zero2(dateObj.getDate());
    const m = zero2(dateObj.getMonth() + 1);
    const y = dateObj.getFullYear();
    return `${d}/${m}/${y}`;
  } catch {
    return 'Selecione';
  }
};

const formatHourMinute = (dateObj) =>
  `${zero2(dateObj.getHours())}:${zero2(dateObj.getMinutes())}`;

const limparTextoParaExibicao = (texto) => {
  if (!texto) return '';
  const linhas = texto.split(/\r?\n/);
  const linhasFiltradas = linhas.filter((linha) => {
    const linhaFormatada = linha.trim().toUpperCase();
    return (
      !linhaFormatada.startsWith('#PEÇAS:') &&
      !linhaFormatada.startsWith('#PECAS:') &&
      !linhaFormatada.startsWith('#IMAGEM_PROMPT:')
    );
  });
  return linhasFiltradas.join('\n').trim();
};

const formatEnderecoParaCidade = (addr = {}) => {
  const city = addr.city || addr.subregion || addr.district || addr.name || '';
  const region = addr.region || '';
  let label = [city, region].filter(Boolean).join(' - ');
  if (addr.isoCountryCode && addr.isoCountryCode !== 'BR') {
    label = label ? `${label}, ${addr.isoCountryCode}` : addr.isoCountryCode;
  }
  return label || 'Indisponível';
};

export default function WeekExploreScreen() {
  const { usuario } = useUsuario();

  const [inputText, setInputText] = useState('');
  const [querOusadia, setQuerOusadia] = useState(false);

  const [cidadeAtualLabel, setCidadeAtualLabel] = useState('');
  const [geoResolving, setGeoResolving] = useState(true);
  const [coordsSelecionadas, setCoordsSelecionadas] = useState({ lat: null, lon: null });

  const [cityModalVisible, setCityModalVisible] = useState(false);

  const cidadesBase = useMemo(
    () => ([
      { nome: "São Paulo", lat: -23.55, lon: -46.63 },
      { nome: "Rio de Janeiro", lat: -22.91, lon: -43.17 },
      { nome: "Belo Horizonte", lat: -19.92, lon: -43.94 },
      { nome: "Curitiba", lat: -25.43, lon: -49.27 },
      { nome: "Porto Alegre", lat: -30.03, lon: -51.23 },
      { nome: "Brasília", lat: -15.78, lon: -47.93 },
      { nome: "Salvador", lat: -12.97, lon: -38.50 },
      { nome: "Fortaleza", lat: -3.73, lon: -38.52 },
      { nome: "Recife", lat: -8.05, lon: -34.90 },
      { nome: "Outra...", lat: null, lon: null },
    ]),
    []
  );

  const [cidadeSelecionada, setCidadeSelecionada] = useState('Local Atual');
  const [cidadeCustom, setCidadeCustom] = useState('');

  const [dataInicial, setDataInicial] = useState(new Date());
  const [horaEvento, setHoraEvento] = useState(new Date());
  const [mostrarDatePicker, setMostrarDatePicker] = useState(false);
  const [mostrarTimePicker, setMostrarTimePicker] = useState(false);
  const [qtdDias, setQtdDias] = useState(5); 

  const temperaturas = Array.from({ length: 31 }, (_, i) => 10 + i); 
  const [temperaturaMedia, setTemperaturaMedia] = useState(25);
  const [buscandoTemperaturas, setBuscandoTemperaturas] = useState(false);

  const [itensSemana, setItensSemana] = useState([]);
  const [gerandoTudo, setGerandoTudo] = useState(false);

  const horaStr = formatHourMinute(horaEvento);

  const handleUseLocation = async () => {
    try {
      setGeoResolving(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setCidadeAtualLabel('Indisponível');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.LocationAccuracy.Balanced,
      });
      const results = await Location.reverseGeocodeAsync({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      });
      const addr = results?.[0];
      const cidadeFmt = addr ? formatEnderecoParaCidade(addr) : 'Indisponível';
      setCidadeAtualLabel(cidadeFmt);
      setCoordsSelecionadas({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      setCidadeSelecionada('Local Atual');
    } catch (e) {
      setCidadeAtualLabel('Indisponível');
    } finally {
      setGeoResolving(false);
    }
  };
  useEffect(() => {
    handleUseLocation();
  }, []);

  const openCityModal = () => {
    if (!geoResolving) setCityModalVisible(true);
  };
  const closeCityModal = () => setCityModalVisible(false);

  const handleSelectCidade = async (value) => {
    closeCityModal();
    setCidadeSelecionada(value);

    if (value === 'Local Atual') {
      await handleUseLocation();
      return;
    }

    if (value !== 'Outra...') {
      const cidadeObj = cidadesBase.find((c) => c.nome === value);
      if (cidadeObj) {
        setCoordsSelecionadas({ lat: cidadeObj.lat, lon: cidadeObj.lon });
      }
      setCidadeCustom('');
    }
  };

  useEffect(() => {
    const buscarTemperaturasSemana = async () => {
      if (!coordsSelecionadas.lat || !coordsSelecionadas.lon) {
        setTemperaturaMedia(25);
        return;
      }

      try {
        setBuscandoTemperaturas(true);
        const dias = [];
        for (let i = 0; i < Math.max(1, Math.min(7, Number(qtdDias) || 1)); i++) {
          const dia = new Date(dataInicial);
          dia.setDate(dia.getDate() + i);

          const res = await getFutureTemperature(
            coordsSelecionadas.lat,
            coordsSelecionadas.lon,
            dia
          );
          const temp = typeof res?.temperatura_mais_proxima === 'number' ? res.temperatura_mais_proxima : 25;
          dias.push(temp);
          //console.log(`🌡️ [Dia ${i + 1}] ${formatDateOnly(dia)} = ${temp}°C`);
        }

        const media =
          dias.length > 0 ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) : 25;

        //console.log('📊 Temperaturas:', dias, '➡️ Média semanal:', media);
        setTemperaturaMedia(media);
      } catch (e) {
        //console.warn('⚠️ Erro ao buscar temperaturas semanais, usando 25 °C.');
        setTemperaturaMedia(25);
      } finally {
        setBuscandoTemperaturas(false);
      }
    };

    buscarTemperaturasSemana();
  }, [coordsSelecionadas, dataInicial, qtdDias, cidadeSelecionada]);

  const montarDias = () => {
    const base = new Date(
      dataInicial.getFullYear(),
      dataInicial.getMonth(),
      dataInicial.getDate()
    );
    const arr = [];
    const total = Math.max(1, Math.min(7, Number(qtdDias) || 1));
    for (let i = 0; i < total; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      arr.push({
        date: d,
        dataApi: formatDateOnly(d),
        loading: false,
        response: '',
        responseOriginal: '',
        imagemBase64: null,
      });
    }
    setItensSemana(arr);
    return arr;
  };

  const validarCamposComuns = () => {
    if (inputText.trim() === '') {
      Alert.alert('Campos', 'Descreva a ocasião para receber as sugestões.');
      return false;
    }
    if (!cidadeSelecionada) {
      Alert.alert('Campos', 'Selecione uma cidade.');
      return false;
    }
    return true;
  };

  const gerarParaIndice = async (index, { diaObj = null } = {}) => {
    try {
      setItensSemana((prev) =>
        prev.map((it, idx) => (idx === index ? { ...it, loading: true } : it))
      );

      const dia = diaObj || itensSemana[index];
      if (!dia) {
        setItensSemana((prev) =>
          prev.map((it, idx) => (idx === index ? { ...it, loading: false } : it))
        );
        return;
      }

      const promptComHora = `${inputText.trim()}\n\n(Informação de horário: ${horaStr})`;

      const payload = {
        prompt_usuario: promptComHora,
        genero: (usuario?.sexo || 'feminino').toString(),
        idade: usuario?.idade ?? 25,
        biotipo: (usuario?.biotipo || 'médio').toString(),
        local_evento:
          cidadeSelecionada === 'Outra...' ? (cidadeCustom || 'Cidade informada') : cidadeSelecionada,
        data_evento: dia.dataApi,
        temperatura: temperaturaMedia,
        quer_ousadia: !!querOusadia,
      };

      const res = await sugerirLookIA(payload, {
        headers: { 'Content-Type': 'application/json' },
      });

      const data = res?.data ?? res;
      const textoOriginal =
        data?.sugestao_texto || 'Não foi possível gerar uma sugestão.';
      const textoLimpo = limparTextoParaExibicao(textoOriginal);
      const img = data?.imagem_url || null;

      setItensSemana((prev) =>
        prev.map((it, idx) =>
          idx === index
            ? {
                ...it,
                loading: false,
                responseOriginal: textoOriginal,
                response: textoLimpo,
                imagemBase64: img,
              }
            : it
        )
      );
    } catch (err) {
      setItensSemana((prev) =>
        prev.map((it, idx) =>
          idx === index ? { ...it, loading: false } : it
        )
      );
    }
  };

  const gerarSemana = async () => {
    if (!validarCamposComuns()) return;

    const dias = montarDias(); 
    setGerandoTudo(true);

    for (let i = 0; i < dias.length; i++) {
      await gerarParaIndice(i, { diaObj: dias[i] });
    }

    setGerandoTudo(false);
  };

  const salvarDia = async (index) => {
    const item = itensSemana[index];
    if (!usuario?.id) {
      Alert.alert('Erro', 'Faça login para salvar o look.');
      return;
    }
    if (!item?.response && !item?.imagemBase64) {
      Alert.alert('Nada para salvar', 'Gere um look para este dia.');
      return;
    }
    try {
      const imageUri = item.imagemBase64
        ? `data:image/png;base64,${item.imagemBase64}`
        : null;
      const titulo = 'Look gerado com IA';
      const descricao = `Look criado com o prompt: ${inputText.trim()}`;
      const dataUso = item.dataApi; 

      const novoLook = {
        usuario_id: usuario.id,
        imagem_uri: imageUri,
        titulo,
        descricao,
        origem: 'IA',
        data_uso: dataUso,
      };

      await cadastrarLook(novoLook);
      Alert.alert(`Dia ${index + 1}`, 'Look cadastrado com sucesso!');
    } catch (err) {
      Alert.alert(
        `Erro ao enviar (dia ${index + 1})`,
        err?.response?.data?.message || err.message
      );
    }
  };

  const onChangeDate = (_, selectedDate) => {
    setMostrarDatePicker(false);
    if (selectedDate) setDataInicial(selectedDate);
  };
  const onChangeTime = (_, selectedTime) => {
    setMostrarTimePicker(false);
    if (selectedTime) setHoraEvento(selectedTime);
  };

  const cidadeLabelAtual =
    cidadeSelecionada === 'Local Atual'
      ? (cidadeAtualLabel && cidadeAtualLabel !== 'Indisponível'
          ? `Local Atual — ${cidadeAtualLabel}`
          : 'Local Atual')
      : cidadeSelecionada;

  return (
    <SafeAreaView style={styles.safeContainer}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 115 + 15 }}
          showsVerticalScrollIndicator
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          <View style={[styles.container, { paddingBottom: 0 }]}>
            <Text style={styles.title}>Planeje seus looks da semana com Sky</Text>
            <Text style={styles.subtitle}>
              As temperaturas médias serão calculadas automaticamente 🌡️
            </Text>
          </View>

          <View className={styles.row}>
            <View style={styles.col}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.label}>Local (cidade)</Text>
                {geoResolving && (
                  <ActivityIndicator
                    size="small"
                    color="#966D46"
                    style={{ marginLeft: 8 }}
                  />
                )}
              </View>

              <Pressable
                style={[
                  styles.fieldWrap,
                  geoResolving && { opacity: 0.6 },
                ]}
                onPress={openCityModal}
                disabled={geoResolving}
              >
                <Text style={styles.fieldText}>{cidadeLabelAtual}</Text>
              </Pressable>

              {cidadeSelecionada === 'Outra...' && (
                <TextInput
                  style={[styles.input, { marginTop: 8 }]}
                  placeholder="Digite a cidade"
                  placeholderTextColor="#966D46"
                  value={cidadeCustom}
                  onChangeText={setCidadeCustom}
                  autoCapitalize="words"
                />
              )}
            </View>
          </View>

          <Modal
            visible={cityModalVisible}
            transparent
            animationType="fade"
            onRequestClose={() => setCityModalVisible(false)}
          >
            <Pressable style={styles.backdrop} onPress={() => setCityModalVisible(false)}>
              <View style={styles.sheet}>
                <Text style={styles.titleModal}>Selecione a cidade</Text>
                <FlatList
                  data={[
                    { value: 'Local Atual', label: (cidadeAtualLabel && cidadeAtualLabel !== 'Indisponível') ? `Local Atual — ${cidadeAtualLabel}` : 'Local Atual' },
                    ...cidadesBase.map((c) => ({ value: c.nome, label: c.nome })),
                  ]}
                  keyExtractor={(item) => item.value}
                  ItemSeparatorComponent={() => <View style={styles.separator} />}
                  renderItem={({ item }) => (
                    <Pressable
                      style={styles.option}
                      onPress={() => handleSelectCidade(item.value)}
                    >
                      <Text style={styles.optionText}>{item.label}</Text>
                      {item.value === cidadeSelecionada && (
                        <Text style={styles.optionCheck}>✓</Text>
                      )}
                    </Pressable>
                  )}
                />
              </View>
            </Pressable>
          </Modal>

          <View style={styles.row}>
            <View style={[styles.col, { marginRight: 8 }]}>
              <Text style={styles.label}>Data inicial</Text>
              <TouchableOpacity onPress={() => setMostrarDatePicker(true)} style={styles.fieldWrap}>
                <Text style={styles.fieldText}>{formatDateDisplay(dataInicial)}</Text>
              </TouchableOpacity>
              {mostrarDatePicker && (
                <DateTimePicker
                  value={dataInicial}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  onChange={onChangeDate}
                />
              )}
            </View>

            <View style={[styles.col, { marginLeft: 8 }]}>
              <Text style={styles.label}>Hora do evento</Text>
              <TouchableOpacity onPress={() => setMostrarTimePicker(true)} style={styles.fieldWrap}>
                <Text style={styles.fieldText}>{formatHourMinute(horaEvento)}</Text>
              </TouchableOpacity>
              {mostrarTimePicker && (
                <DateTimePicker
                  value={horaEvento}
                  mode="time"
                  is24Hour
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onChangeTime}
                />
              )}
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.col, { marginRight: 8 }]}>
              <Text style={styles.label}>Dias</Text>
              <View style={styles.fieldWrap}>
                <Picker selectedValue={qtdDias} onValueChange={(v) => setQtdDias(v)}>
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <Picker.Item key={n} label={`${n}`} value={n} />
                  ))}
                </Picker>
              </View>
            </View>
            <View style={[styles.col, { marginLeft: 8 }]}>
              <Text style={styles.label}>Temp. média (°C)</Text>
              <View style={[styles.fieldWrap, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                {buscandoTemperaturas ? (
                  <>
                    <ActivityIndicator size="small" color="#966D46" />
                  </>
                ) : (
                  <Text style={{ color: '#5b3e2b', fontSize: 16 }}>
                    {temperaturaMedia}°C
                  </Text>
                )}
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 10 }}>
            <Text style={{ color: '#966D46', fontSize: 15, marginRight: 10 }}>
              Quero um look ousado
            </Text>
            <Switch
              value={querOusadia}
              onValueChange={setQuerOusadia}
              trackColor={{ false: '#e8caad', true: '#966D46' }}
              thumbColor="#fff"
            />
          </View>

          <TextInput
            style={styles.input}
            placeholder="Ex: Looks para a semana de trabalho no escritório"
            placeholderTextColor="#966D46"
            multiline
            value={inputText}
            onChangeText={setInputText}
          />

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <TouchableOpacity
              style={[styles.button, { flex: 1, opacity: gerandoTudo ? 0.6 : 1 }]}
              onPress={gerarSemana}
              disabled={gerandoTudo}
            >
              <Text style={styles.buttonText}>
                {gerandoTudo ? 'Gerando...' : 'Gerar semana'}
              </Text>
            </TouchableOpacity>
          </View>

          {itensSemana.map((item, idx) => (
            <View key={item.dataApi} style={[styles.responseBox, { marginTop: 16 }]}>
              <Text style={{ fontWeight: 'bold', fontSize: 16, color: '#966D46', marginBottom: 6 }}>
                Dia {idx + 1} — {formatDateDisplay(item.date)}
              </Text>

              <View
                style={{
                  backgroundColor: '#fff8f3',
                  padding: 14,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: '#e8caad',
                  marginBottom: 12,
                  maxHeight: 300,
                }}
              >
                {item.loading ? (
                  <ActivityIndicator size="large" color="#966D46" />
                ) : (
                  <ScrollView nestedScrollEnabled>
                    {item.imagemBase64 ? (
                      <Image
                        source={{ uri: `data:image/png;base64,${item.imagemBase64}` }}
                        style={{
                          width: 220,
                          height: 220,
                          alignSelf: 'center',
                          borderRadius: 18,
                          marginVertical: 10,
                        }}
                        resizeMode="contain"
                      />
                    ) : null}

                    <Text style={{ color: '#5b3e2b', fontSize: 15, lineHeight: 22 }}>
                      {item.response || 'Sem sugestão para este dia ainda.'}
                    </Text>
                  </ScrollView>
                )}
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.secondaryButton, { opacity: item.loading ? 0.6 : 1 }]}
                  onPress={() => salvarDia(idx)}
                  disabled={item.loading}
                >
                  <Text style={styles.secondaryButtonText}>Salvar Look</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryButton, { opacity: item.loading ? 0.6 : 1 }]}
                  onPress={() => {
                    gerarParaIndice(idx);
                  }}
                  disabled={item.loading}
                >
                  <Text style={styles.secondaryButtonText}>Gerar Outro</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}

          {gerandoTudo && (
            <ActivityIndicator size="large" color="#966D46" style={{ marginTop: 18 }} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomNavBar/>
    </SafeAreaView>
  );
}

