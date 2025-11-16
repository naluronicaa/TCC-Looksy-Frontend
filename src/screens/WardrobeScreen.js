import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  TextInput,
  SafeAreaView,
  Alert,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import BottomNavBar from '../components/navigation-bar/NavBar';
import { cadastrarRoupa } from '../services/clothesService';
import { useUsuario } from '../contexts/UserContext';
import { Picker } from '@react-native-picker/picker';
import { analisarRoupaVisual } from '../services/iaService';
import styles from '../styles/wardrobe-style';
import * as ImageManipulator from 'expo-image-manipulator';

const categoriaList = ['Parte de Cima', 'Parte de Baixo', 'Calçados', 'Acessórios', 'Corpo Inteiro'];
const subtipoList   = ['Camiseta', 'Blusa', 'Casaco', 'Jaqueta', 'Calça', 'Saia', 'Short', 'Tênis', 'Bota', 'Sandália', 'Óculos', 'Chapéu', 'Bolsa', 'Jóias', 'Vestido', 'Macacão'];
const corList       = ['Preto', 'Branco', 'Cinza', 'Azul', 'Verde', 'Vermelho', 'Amarelo', 'Rosa', 'Bege', 'Marrom', 'Colorido'];
const tecidoList    = ['Algodão', 'Linho', 'Poliéster', 'Jeans', 'Couro', 'Sintético', 'Viscose', 'Tricô', 'Outro'];
const estacaoList   = ['Verão', 'Inverno', 'Primavera', 'Outono', 'Qualquer'];
const generoList    = ['Feminino', 'Masculino', 'Neutro'];
const faixaEtariaList = ['Jovem', 'Adulto', 'Maduro', 'Qualquer'];

const contextosList = [
  'Trabalho', 'Passeio de dia', 'Esportes', 'Formal', 'Encontro',
  'Balada', 'Férias', 'Casa', 'Escola', 'Outros'
];

const reduzirImagem = async (uri) => {
  try {
    const result = await ImageManipulator.manipulateAsync(
      uri,
      [{ resize: { width: 800 } }], 
      { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
    );
    return result;
  } catch (error) {
    console.error('Erro ao reduzir imagem:', error);
    return null;
  }
};


const norm = (s) => (s || '').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const titleCase = (s) =>
  (s || '').toLowerCase().replace(/(^|\s|[-_/])([a-zá-ú])/g, (_, sep, ch) => sep + ch.toUpperCase());

const pickFromList = (val, list) => {
  const v = norm(val);
  if (!v) return '';
  const found = list.find(opt => norm(opt).includes(v) || v.includes(norm(opt)));
  return found || '';
};

const guessMimeFromUri = (uri) => {
  if (!uri) return 'jpeg';
  const ext = uri.split('?')[0].split('.').pop()?.toLowerCase();
  if (ext === 'png') return 'png';
  if (ext === 'webp') return 'webp';
  if (ext === 'jpg' || ext === 'jpeg') return 'jpeg';
  return 'jpeg';
};

const mapCategoriaToUI = (iaCategoria, iaNome) => {
  const c = norm(iaCategoria);
  const n = norm(iaNome);
  const is = (x) => c.includes(x) || n.includes(x);

  if (is('camisa') || is('camiseta') || is('blusa') || is('jaqueta') || is('casaco') || is('cardig') || is('sueter') || is('trico')) {
    return 'Parte de Cima';
  }
  if (is('calca') || is('saia') || is('short') || is('bermuda') || is('jeans')) return 'Parte de Baixo';
  if (is('calcado') || is('tenis') || is('bota') || is('sandalia') || is('sapato') || is('mule') || is('oxford')) return 'Calçados';
  if (is('vestido') || is('macacao') || is('corpo inteiro')) return 'Corpo Inteiro';
  if (is('acessorio') || is('cinto') || is('bolsa') || is('colar') || is('brinco') || is('anel') || is('relogio') || is('oculos') || is('chapeu') || is('joias') || is('lenco') || is('cachecol')) return 'Acessórios';
  return '';
};

const mapEstacao = (ia) => {
  const v = norm(ia);
  if (v.includes('inverno')) return 'Inverno';
  if (v.includes('verao')) return 'Verão';
  if (v.includes('primavera')) return 'Primavera';
  if (v.includes('outono')) return 'Outono';
  if (v.includes('ambos') || v.includes('qualquer')) return 'Qualquer';
  return '';
};

const mapGenero = (ia) => {
  const v = norm(ia);
  if (v.includes('fem')) return 'Feminino';
  if (v.includes('masc')) return 'Masculino';
  if (v.includes('neutro') || v.includes('unissex')) return 'Neutro';
  return '';
};

const mapFaixa = (ia) => {
  const v = norm(ia);
  if (v.includes('jov')) return 'Jovem';
  if (v.includes('adult')) return 'Adulto';
  if (v.includes('madur')) return 'Maduro';
  if (v.includes('qualquer')) return 'Qualquer';
  return '';
};

const mapTecido = (ia) => {
  const v = norm(ia);
  if (!v) return 'Outro';
  if (v.includes('trico')) return 'Tricô';
  return pickFromList(ia, tecidoList) || 'Outro';
};

const ctxSyn = [
  { match: ['casual', 'dia a dia', 'cotidiano'], to: 'Passeio de dia' },
  { match: ['trabalho', 'office', 'escritorio'], to: 'Trabalho' },
  { match: ['balada', 'noitada', 'festa'], to: 'Balada' },
  { match: ['esporte', 'esportes', 'treino'], to: 'Esportes' },
  { match: ['formal', 'social'], to: 'Formal' },
  { match: ['encontro', 'date'], to: 'Encontro' },
  { match: ['casa', 'home', 'conforto'], to: 'Casa' },
  { match: ['escola', 'faculdade'], to: 'Escola' },
];

export default function WardrobeScreen({ navigation }) {
  const [fotoUri, setFotoUri] = useState(null);
  const [fotoBase64, setFotoBase64] = useState(null);

  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('');
  const [subtipo, setSubtipo] = useState('');

  const [cores, setCores] = useState([]);

  const [tecido, setTecido] = useState('');
  const [estacao, setEstacao] = useState('');
  const [genero, setGenero] = useState('');
  const [faixaEtaria, setFaixaEtaria] = useState('');
  const [marca, setMarca] = useState('');
  const [detalhes, setDetalhes] = useState('');
  const [recusada, setRecusada] = useState('0');

  const [ocasiaoEspecifica, setOcasiaoEspecifica] = useState('');
  const [selectedContexts, setSelectedContexts] = useState([]);

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [loadingIA, setLoadingIA] = useState(false);

  const { usuario } = useUsuario();

  const handleImagem = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão negada', 'Você precisa permitir o acesso à galeria.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled && result.assets.length > 0) {
      const img = result.assets[0];
      const reduced = await reduzirImagem(img.uri);
      if (reduced) {
        setFotoUri(reduced.uri);
        setFotoBase64(reduced.base64);
        Alert.alert('Imagem carregada com sucesso!');
      } else {
        Alert.alert('Erro', 'Não foi possível carregar a imagem.');
      }
    }
  };


  const handleCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão negada', 'Você precisa permitir o uso da câmera.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled && result.assets.length > 0) {
      const img = result.assets[0];
      const reduced = await reduzirImagem(img.uri);
      if (reduced) {
        setFotoUri(reduced.uri);
        setFotoBase64(reduced.base64);
        Alert.alert('Foto tirada com sucesso!');
      } else {
        Alert.alert('Erro', 'Não foi possível tirar a imagem.');
      }
    }
  };

  const toggleContext = (ctx) => {
    setSelectedContexts((prev) =>
      prev.includes(ctx) ? prev.filter((c) => c !== ctx) : [...prev, ctx]
    );
  };

  const toggleCor = (c) => {
    setCores((prev) => {
      const exists = prev.includes(c);
      const next = exists ? prev.filter(x => x !== c) : [...prev, c];
      if (nome.trim()) {
        const base = nome.split(' - ')[0];
        setNome(next.length ? `${base} - ${next.join(', ')}` : base);
      }
      return next;
    });
  };

  const normalizeIaResponse = (raw) => {
    try {
      if (raw && typeof raw === 'object' && 'data' in raw) return raw.data;
      if (raw && typeof raw === 'object') return raw;
      if (typeof raw === 'string') return JSON.parse(raw);
    } catch (_) {}
    return {}; 
  };

  const handlePreencherAutomaticamente = async () => {
    if (!fotoBase64) {
      Alert.alert('Ops', 'Selecione ou tire uma foto antes.');
      return;
    }
    setLoadingIA(true);
    try {
      const raw = await analisarRoupaVisual(fotoBase64);
      const res = normalizeIaResponse(raw);

      if (!res.ok) {
        Alert.alert('Falha na análise', res.erro || 'Tente novamente.');
        
        return;
      }

      setLoadingIA(false);

      const a = res.atributos || {};

      const catUI = mapCategoriaToUI(a.categoria, a.nome);
      const subUI =
        subtipoList.find(s => norm(a.nome || '').includes(norm(s)) || norm(a.categoria || '').includes(norm(s))) || '';

      const coresUI = Array.isArray(a.cor)
        ? Array.from(new Set(a.cor.map((c) => pickFromList(c, corList)).filter(Boolean)))
        : [];

      const tecidoUI = mapTecido(a.tecido) || '';
      const estacaoUI = mapEstacao(a.estacao_ideal) || '';
      const generoUI = mapGenero(a.genero_uso) || '';
      const faixaUI = mapFaixa(a.faixa_etaria_uso) || '';

      setCategoria(catUI || '');
      setSubtipo(subUI || '');
      setCores(coresUI);
      setTecido(tecidoUI);
      setEstacao(estacaoUI);
      setGenero(generoUI);
      setFaixaEtaria(faixaUI);
      setMarca(a.marca || '');
      setDetalhes(a.detalhes || ''); 
      setRecusada('0');
      setOcasiaoEspecifica(a.ocasiao_especifica || '');

      const iaCtx = Array.isArray(a.contextos) ? a.contextos : [];
      let mappedCtx = contextosList.filter((ctx) =>
        iaCtx.some((raw) => norm(raw).includes(norm(ctx)) || norm(ctx).includes(norm(raw)))
      );
      if (mappedCtx.length === 0 && iaCtx.length > 0) {
        const add = new Set();
        iaCtx.forEach(raw => {
          const v = norm(raw);
          ctxSyn.forEach(rule => {
            if (rule.match.some(m => v.includes(norm(m)))) add.add(rule.to);
          });
        });
        mappedCtx = [...add];
      }
      if (mappedCtx.length === 0 && iaCtx.length > 0) mappedCtx = ['Outros'];
      setSelectedContexts(mappedCtx);

      const baseNome = titleCase(a.nome || a.categoria || subUI || 'Peça');
      const nomeComCor = coresUI.length ? `${baseNome} - ${coresUI.join(', ')}` : baseNome;
      setNome(nomeComCor);

      Alert.alert('Prontinho!', 'Campos preenchidos. Revise e toque em Salvar.');
    } catch (error) {
      setLoadingIA(false);
      Alert.alert('Erro na IA', error?.response?.data?.erro || error.message || 'Erro ao analisar a imagem.');
    }
  };

  const handleSalvar = async () => {
    if (!categoria || !subtipo || cores.length === 0 || !tecido || !estacao || !genero || !nome.trim()) {
      Alert.alert('Preencha todos os campos obrigatórios');
      return;
    }

    try {
      const mime = guessMimeFromUri(fotoUri);
      const fotoField = fotoBase64
        ? `data:image/${mime};base64,${fotoBase64}`
        : (fotoUri || null);

      const novaRoupa = {
        nome: nome.trim(),
        foto_uri: fotoField,
        categoria,
        subtipo,
        cor: cores.join(', '), 
        tecido,
        estacao_ideal: estacao,
        usos: selectedContexts,
        ocasiao_especifica: ocasiaoEspecifica,
        genero_uso: genero,
        faixa_etaria_uso: faixaEtaria,
        marca,
        detalhes,
        recusada: parseInt(recusada) || 0,
      };

      await cadastrarRoupa(novaRoupa);
      Alert.alert(
        "Sucesso!",
        "Peça salva com sucesso! Gostaria de adicionar outra?",
        [
          {
            text: "Sim",
            onPress: () => resetForm()
          },
          {
            text: "Não",
            onPress: () => navigation.navigate("Roupas")
          }
        ]
      );
    } catch (error) {
      Alert.alert('Erro ao salvar roupa', error.response?.data?.message || error.message);
    }
  };

  const resetForm = () => {
    setFotoUri(null);
    setFotoBase64(null);
    setNome('');
    setCategoria('');
    setSubtipo('');
    setCores([]);
    setTecido('');
    setEstacao('');
    setGenero('');
    setFaixaEtaria('');
    setMarca('');
    setDetalhes('');
    setRecusada('0');
    setSelectedContexts([]);
    setOcasiaoEspecifica('');
  };

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const disabledAuto = !fotoBase64 || loadingIA;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.title}>Salvar sua Peça de Roupa</Text>

          <View style={styles.imageButtonsRow}>
            <TouchableOpacity style={styles.imageButton} onPress={handleImagem}>
              <Ionicons name="image-outline" size={20} color="#fff" />
              <Text style={styles.imageButtonText}>Galeria</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.imageButton} onPress={handleCamera}>
              <Ionicons name="camera-outline" size={20} color="#fff" />
              <Text style={styles.imageButtonText}>Tirar Foto</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.imageButton, { backgroundColor: disabledAuto ? '#bda48f' : '#966D46' }]}
              disabled={disabledAuto}
              onPress={handlePreencherAutomaticamente}
            >
              <Ionicons name="sparkles-outline" size={20} color="#fff" />
              <Text style={styles.imageButtonText}>Preencher</Text>
            </TouchableOpacity>
          </View>

          {fotoUri && <Image source={{ uri: fotoUri }} style={styles.previewImage} />}

          {loadingIA && (
            <View style={{ alignItems: 'center', marginVertical: 10 }}>
              <ActivityIndicator color="#966D46" size="large" />
              <Text style={{ color: '#966D46', marginTop: 5 }}>Analisando a imagem...</Text>
            </View>
          )}

          <Text style={styles.label}>Nome da peça *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Suéter - Bege, Preto"
            value={nome}
            onChangeText={setNome}
          />

          <Text style={styles.label}>Categoria *</Text>
          <View style={styles.dropdownWrap}>
            <Picker
              selectedValue={categoria}
              onValueChange={setCategoria}
              style={styles.picker}
              itemStyle={styles.pickerItemIOS}
              mode={Platform.OS === 'android' ? 'dropdown' : undefined}
              dropdownIconColor="#966D46"
              dropdownIconRippleColor="#e8caad"
            >
              <Picker.Item label="Selecione..." value="" color="#aaa" />
              {categoriaList.map(c => <Picker.Item key={c} label={c} value={c} />)}
            </Picker>
          </View>

          <Text style={styles.label}>Tipo/Subtipo *</Text>
          <View style={styles.dropdownWrap}>
            <Picker
              selectedValue={subtipo}
              onValueChange={setSubtipo}
              style={styles.picker}
              itemStyle={styles.pickerItemIOS}
              mode={Platform.OS === 'android' ? 'dropdown' : undefined}
              dropdownIconColor="#966D46"
              dropdownIconRippleColor="#e8caad"
            >
              <Picker.Item label="Selecione..." value="" color="#aaa" />
              {subtipoList.map(s => <Picker.Item key={s} label={s} value={s} />)}
            </Picker>
          </View>

          <Text style={styles.label}>Cores *</Text>
          <View style={styles.checkboxGroup}>
            {corList.map((c) => {
              const active = cores.includes(c);
              return (
                <TouchableOpacity
                  key={c}
                  style={active ? styles.checkboxItemActive : styles.checkboxItem}
                  onPress={() => toggleCor(c)}
                >
                  <Text style={active ? styles.checkboxTextActive : styles.checkboxText}>{c}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Tecido *</Text>
          <View style={styles.dropdownWrap}>
            <Picker
              selectedValue={tecido}
              onValueChange={setTecido}
              style={styles.picker}
              itemStyle={styles.pickerItemIOS}
              mode={Platform.OS === 'android' ? 'dropdown' : undefined}
              dropdownIconColor="#966D46"
              dropdownIconRippleColor="#e8caad"
            >
              <Picker.Item label="Selecione..." value="" color="#aaa" />
              {tecidoList.map(t => <Picker.Item key={t} label={t} value={t} />)}
            </Picker>
          </View>

          <Text style={styles.label}>Estação ideal *</Text>
          <View style={styles.dropdownWrap}>
            <Picker
              selectedValue={estacao}
              onValueChange={setEstacao}
              style={styles.picker}
              itemStyle={styles.pickerItemIOS}
              mode={Platform.OS === 'android' ? 'dropdown' : undefined}
              dropdownIconColor="#966D46"
              dropdownIconRippleColor="#e8caad"
            >
              <Picker.Item label="Selecione..." value="" color="#aaa" />
              {estacaoList.map(e => <Picker.Item key={e} label={e} value={e} />)}
            </Picker>
          </View>

          <Text style={styles.label}>Contextos (usos)</Text>
          <View style={styles.checkboxGroup}>
            {contextosList.map((ctx) => {
              const active = selectedContexts.includes(ctx);
              return (
                <TouchableOpacity
                  key={ctx}
                  style={active ? styles.checkboxItemActive : styles.checkboxItem}
                  onPress={() => toggleContext(ctx)}
                >
                  <Text style={active ? styles.checkboxTextActive : styles.checkboxText}>{ctx}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Ocasião específica (opcional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Entrevista de emprego, casamento, trilha..."
            value={ocasiaoEspecifica}
            onChangeText={setOcasiaoEspecifica}
          />

          <Text style={styles.label}>Gênero de uso *</Text>
          <View style={styles.dropdownWrap}>
            <Picker
              selectedValue={genero}
              onValueChange={setGenero}
              style={styles.picker}
              itemStyle={styles.pickerItemIOS}
              mode={Platform.OS === 'android' ? 'dropdown' : undefined}
              dropdownIconColor="#966D46"
              dropdownIconRippleColor="#e8caad"
            >
              <Picker.Item label="Selecione..." value="" color="#aaa" />
              {generoList.map(g => <Picker.Item key={g} label={g} value={g} />)}
            </Picker>
          </View>

          <Text style={styles.label}>Faixa etária</Text>
          <View style={styles.dropdownWrap}>
            <Picker
              selectedValue={faixaEtaria}
              onValueChange={setFaixaEtaria}
              style={styles.picker}
              itemStyle={styles.pickerItemIOS}
              mode={Platform.OS === 'android' ? 'dropdown' : undefined}
              dropdownIconColor="#966D46"
              dropdownIconRippleColor="#e8caad"
            >
              <Picker.Item label="Selecione..." value="" color="#aaa" />
              {faixaEtariaList.map(f => <Picker.Item key={f} label={f} value={f} />)}
            </Picker>
          </View>

          <Text style={styles.label}>Marca</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Zara"
            value={marca}
            onChangeText={setMarca}
          />

          <Text style={styles.label}>Detalhes</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Gola alta, com botões, etc."
            value={detalhes}
            onChangeText={setDetalhes}
          />

          <TouchableOpacity style={styles.saveButton} onPress={handleSalvar}>
            <Text style={styles.saveButtonText}>Salvar</Text>
          </TouchableOpacity>
        </ScrollView>

        {!keyboardVisible && <BottomNavBar activeTab="Adicionar" />}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
