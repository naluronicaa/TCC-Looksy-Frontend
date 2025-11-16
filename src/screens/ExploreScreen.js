import React, { useState, useEffect, useMemo } from 'react';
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
  Switch,
  Modal,
  Pressable,
  FlatList,
  StyleSheet,
} from 'react-native';
import * as Location from 'expo-location';
import BottomNavBar from '../components/navigation-bar/NavBar';
import styles from '../styles/explore-styles';
import { useUsuario } from '../contexts/UserContext';
import { sugerirLookIA } from '../services/iaService';
import { marcarRecusadasPorTexto } from '../services/clothesService';
import { cadastrarLook } from '../services/looksService';
import { getFutureTemperature } from '../services/weatherService';
import { useNavigation } from "@react-navigation/native";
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

const toNumberOrNull = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const extractIdsFromHashFooter = (texto) => {
  if (!texto) return [];
  const lines = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    const up = lines[i].toUpperCase();
    if (up.startsWith('#PEÇAS:') || up.startsWith('#PECAS:')) {
      const parts = lines[i].split(':', 2);
      if (parts.length < 2) return [];
      return parts[1]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => String(s));
    }
  }
  return [];
};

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

export default function ExploreScreen() {
  const { usuario } = useUsuario();
  const navigation = useNavigation();

  const [inputText, setInputText] = useState('');
  const [response, setResponse] = useState('');
  const [responseOriginal, setResponseOriginal] = useState('');
  const [imagemBase64, setImagemBase64] = useState(null);
  const [loading, setLoading] = useState(false);
  const [querOusadia, setQuerOusadia] = useState(false);

  const [cidadeAtualLabel, setCidadeAtualLabel] = useState('');
  const [geoResolving, setGeoResolving] = useState(true);
  const [coordsSelecionadas, setCoordsSelecionadas] = useState({ lat: null, lon: null });

  const [temperaturaSelecionada, setTemperaturaSelecionada] = useState(25);
  const [tempLoading, setTempLoading] = useState(true);

  const [dataEvento, setDataEvento] = useState(new Date());
  const [horaEvento, setHoraEvento] = useState(new Date());
  const [mostrarDatePicker, setMostrarDatePicker] = useState(false);
  const [mostrarTimePicker, setMostrarTimePicker] = useState(false);

  const [cidadeSelecionada, setCidadeSelecionada] = useState('Local Atual');
  const [cidadeCustom, setCidadeCustom] = useState('');
  const [cityModalVisible, setCityModalVisible] = useState(false);

  const cidadesBase = useMemo(() => ([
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
  ]), []);

  const temperaturas = useMemo(() => Array.from({ length: 31 }, (_, i) => 10 + i), []);

  const cidadeParaEnviar =
    cidadeSelecionada === 'Outra...'
      ? cidadeCustom.trim()
      : cidadeSelecionada === 'Local Atual'
        ? (cidadeAtualLabel || '').trim()
        : cidadeSelecionada;

  const dataApiSomenteDia = formatDateOnly(dataEvento);
  const dataVisual = formatDateDisplay(dataEvento);
  const horaStr = formatHourMinute(horaEvento);
  const tempNumero = toNumberOrNull(temperaturaSelecionada);
  const idadeNumero = usuario?.idade ? toNumberOrNull(usuario.idade) : null;

  const handleUseLocation = async () => {
    try {
      setGeoResolving(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setCidadeAtualLabel('Indisponível');
        setGeoResolving(false);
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
      setCoordsSelecionadas({
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
      });
      setCidadeSelecionada('Local Atual');
    } catch {
      setCidadeAtualLabel('Indisponível');
    } finally {
      setGeoResolving(false);
    }
  };

  useEffect(() => {
    handleUseLocation();
  }, []);

  const openCityModal = () => {
    if (geoResolving) return;
    setCityModalVisible(true);
  };
  const closeCityModal = () => setCityModalVisible(false);

  const handleSelectCidade = async (value) => {
    closeCityModal();
    if (geoResolving) return;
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
    const buscarTemp = async () => {
      if (!coordsSelecionadas.lat || !coordsSelecionadas.lon) return;

      setTempLoading(true);
      try {
        const dataHora = new Date(
          dataEvento.getFullYear(),
          dataEvento.getMonth(),
          dataEvento.getDate(),
          horaEvento.getHours(),
          horaEvento.getMinutes()
        );

        const resultado = await getFutureTemperature(
          coordsSelecionadas.lat,
          coordsSelecionadas.lon,
          dataHora
        );


        if (resultado && typeof resultado.temperatura_mais_proxima === "number") {
          const tempNum = Math.round(resultado.temperatura_mais_proxima);
          setTemperaturaSelecionada(tempNum);
        } else {
          //console.warn("Temperatura inválida, mantendo valor atual:", temperaturaSelecionada);
        }
      } catch (e) {
        //console.error("Erro ao buscar temperatura:", e.message);
      } finally {
        setTimeout(() => setTempLoading(false), 1000);
      }
    };

    buscarTemp();
  }, [coordsSelecionadas, dataEvento, horaEvento, cidadeSelecionada]);

  const handleSuggestion = async () => {
    if (inputText.trim() === '') {
      Alert.alert('Campos', 'Descreva a ocasião para receber uma sugestão.');
      return;
    }
    if (!usuario) {
      Alert.alert('Erro', 'Faça login para usar esta função.');
      return;
    }
    if (!cidadeParaEnviar) {
      Alert.alert(
        'Campos',
        cidadeSelecionada === 'Local Atual'
          ? 'Não foi possível detectar sua cidade. Selecione outra opção ou tente novamente.'
          : 'Selecione ou informe uma cidade.'
      );
      return;
    }
    if (cidadeSelecionada === 'Outra...' && cidadeCustom.trim() === '') {
      Alert.alert('Campos', 'Digite a cidade quando escolher "Outra...".');
      return;
    }
    if (!dataApiSomenteDia) {
      Alert.alert('Campos', 'Escolha uma data válida.');
      return;
    }
    if (tempNumero === null) {
      Alert.alert('Campos', 'Selecione a temperatura.');
      return;
    }

    setLoading(true);
    setResponse('');
    setResponseOriginal('');
    setImagemBase64(null);

    try {
      const promptComHora = `${inputText.trim()}\n\n(Informação de horário: ${horaStr})`;

      const payload = {
        prompt_usuario: promptComHora,
        genero: (usuario?.sexo || 'feminino').toString(),
        idade: idadeNumero ?? 25,
        biotipo: (usuario?.biotipo || 'médio').toString(),
        local_evento: cidadeParaEnviar,
        data_evento: dataApiSomenteDia,
        temperatura: tempNumero,
        quer_ousadia: !!querOusadia,
      };

      const res = await sugerirLookIA(payload, {
        headers: { 'Content-Type': 'application/json' },
      });

      const data = res?.data ?? res;
      const textoOriginal = data?.sugestao_texto || 'Não foi possível gerar uma sugestão.';
      const textoLimpo = limparTextoParaExibicao(textoOriginal);

      setResponseOriginal(textoOriginal);
      setResponse(textoLimpo);
      setImagemBase64(data?.imagem_url || null);

      const _ids = extractIdsFromHashFooter(textoOriginal);
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.erro ||
        err?.message ||
        'Erro ao gerar look';
      Alert.alert('Erro', String(msg));
    } finally {
      setLoading(false);
    }
  };

  const handleNewSuggestion = async () => {
    const hasImage = Boolean(imagemBase64 || response?.imagem_uri);
    if (!hasImage) {
      Alert.alert('Não foi gerado um look!', 'Selecione a opção de sugerir look!');
      return;
    }
    try {
      if (responseOriginal) {
        await marcarRecusadasPorTexto(responseOriginal);
      }
    } catch (e) {
      //console.error(e);
    }

    await handleSuggestion();
  };

  const handleSaveLook = async () => {
    if (!usuario?.id) {
      Alert.alert('Erro', 'Faça login para salvar o look.');
      return;
    }

    const hasImage = Boolean(imagemBase64 || response?.imagem_uri);
    if (!hasImage) {
      Alert.alert('Nada para salvar', 'Gere um look antes de salvar.');
      return;
    }

    try {
      const imageUri = imagemBase64
        ? `data:image/png;base64,${imagemBase64}`
        : response?.imagem_uri || null;

      const titulo = 'Look gerado com IA';
      const descricao = `Look criado com o prompt: ${inputText.trim()}`;
      const dataUso = dataApiSomenteDia; 

      const novoLook = {
        usuario_id: usuario.id,
        imagem_uri: imageUri,
        titulo,
        descricao,
        origem: 'IA',
        data_uso: dataUso,
      };

      await cadastrarLook(novoLook);
      Alert.alert(
        "Look cadastrado com sucesso!",
        "Deseja Criar mais?",
        [
          { text: "Continuar", style: "cancel" },
          { text: "Ver meus Looks", onPress: () => navigation.navigate("Looks") }
        ],
        { cancelable: true }
      );

    } catch (err) {
      Alert.alert('Erro ao enviar look', err?.response?.data?.message || err.message);
    }
  };

  const onChangeDate = (_, selectedDate) => {
    setMostrarDatePicker(false);
    if (selectedDate) setDataEvento(selectedDate);
  };
  const onChangeTime = (_, selectedTime) => {
    setMostrarTimePicker(false);
    if (selectedTime) setHoraEvento(selectedTime);
  };

  const cidadeLabelAtual = useMemo(() => {
    if (cidadeSelecionada === 'Local Atual') {
      return (cidadeAtualLabel && cidadeAtualLabel !== 'Indisponível')
        ? `Local Atual — ${cidadeAtualLabel}`
        : 'Local Atual';
    }
    return cidadeSelecionada;
  }, [cidadeSelecionada, cidadeAtualLabel]);

  return (
    <SafeAreaView style={styles.safeContainer}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: 115 + 15,
          }}
          showsVerticalScrollIndicator
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
        >
          <View style={[styles.container, { paddingBottom: 0 }]}>
            <Text style={styles.title}>Sky: Sua IA estilista</Text>
            <Text style={styles.subtitle}>Descreva a ocasião para receber uma sugestão:</Text>
          </View>

          <View style={styles.row}>
            <View style={[styles.col, { marginRight: 8 }]}>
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
            onRequestClose={closeCityModal}
          >
            <Pressable style={styles.backdrop} onPress={closeCityModal}>
              <View style={styles.sheet}>
                <Text style={styles.titleModal}>Selecione a cidade</Text>
                <FlatList
                  data={[
                    { value: 'Local Atual', label: (cidadeAtualLabel && cidadeAtualLabel !== 'Indisponível') ? `Local Atual — ${cidadeAtualLabel}` : 'Local Atual' },
                    ...cidadesBase.map(c => ({ value: c.nome, label: c.nome })),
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
              <Text style={styles.label}>Data do evento</Text>
              <TouchableOpacity
                onPress={() => setMostrarDatePicker(true)}
                style={styles.fieldWrap}
              >
                <Text style={styles.fieldText}>
                  {dataVisual || 'Selecione'}
                </Text>
              </TouchableOpacity>
              {mostrarDatePicker && (
                <DateTimePicker
                  value={dataEvento}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'inline' : 'default'}
                  onChange={onChangeDate}
                />
              )}
            </View>

            <View style={[styles.col, { marginLeft: 8 }]}>
              <Text style={styles.label}>Hora do evento</Text>
              <TouchableOpacity
                onPress={() => setMostrarTimePicker(true)}
                style={styles.fieldWrap}
              >
                <Text style={styles.fieldText}>{horaStr}</Text>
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

            <View style={[styles.col, { marginLeft: 8 }]}>
              <Text style={styles.label}>Temp (°C)</Text>
              <View style={[styles.fieldWrap, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}>
                {tempLoading ? (
                  <>
                    <ActivityIndicator size="small" color="#966D46" />
                    <Text style={{ color: '#966D46', marginLeft: 6 }}></Text>
                  </>
                ) : (
                  <Picker
                    mode={Platform.OS === 'android' ? 'dropdown' : undefined}
                    selectedValue={temperaturaSelecionada}
                    onValueChange={(v) => setTemperaturaSelecionada(v)}
                    style={{ flex: 1 }}
                  >
                    {temperaturas.map((t) => (
                      <Picker.Item key={t} label={`${t}°C`} value={t} />
                    ))}
                  </Picker>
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
            placeholder="Ex: Preciso de um look para um jantar romântico à noite"
            placeholderTextColor="#966D46"
            multiline
            value={inputText}
            onChangeText={setInputText}
          />

          <TouchableOpacity
            style={styles.button}
            onPress={handleSuggestion}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Gerando...' : 'Sugerir Look'}
            </Text>
          </TouchableOpacity>

          {loading && (
            <ActivityIndicator
              size="large"
              color="#966D46"
              style={{ marginTop: 18 }}
            />
          )}

          {response !== '' && (
            <View style={styles.responseBox}>
              <Text
                style={{
                  fontWeight: 'bold',
                  fontSize: 16,
                  color: '#966D46',
                  marginBottom: 6,
                }}
              >
                Sugestão de Look:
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
                <ScrollView nestedScrollEnabled>
                  {imagemBase64 && (
                    <Image
                      source={{
                        uri: 'data:image/png;base64,' + imagemBase64,
                      }}
                      style={{
                        width: 220,
                        height: 220,
                        alignSelf: 'center',
                        borderRadius: 18,
                        marginVertical: 10,
                      }}
                      resizeMode="contain"
                    />
                  )}
                  <Text
                    style={{
                      color: '#5b3e2b',
                      fontSize: 15,
                      lineHeight: 22,
                    }}
                  >
                    {response}
                  </Text>
                </ScrollView>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={handleSaveLook}
                >
                  <Text style={styles.secondaryButtonText}>Salvar Look</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={handleNewSuggestion}
                >
                  <Text style={styles.secondaryButtonText}>Gerar Outro Look</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomNavBar activeTab="IA" />
    </SafeAreaView>
  );
}


