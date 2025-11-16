# 👗 Looksy – Moda com Inteligência e Personalização

Looksy é um aplicativo mobile desenvolvido em **React Native + Expo**, criado para ajudar você a montar looks personalizados com base no clima, ocasião, estilo e preferências.

Com interface moderna, modo escuro, IA integrada (“Sky”) e organização inteligente do guarda-roupa, o Looksy funciona como sua stylist digital. 💅✨

---

## 📱 Funcionalidades Principais

- 🔐 **Autenticação completa** (Login / Signup)
- 📸 **Upload de peças com imagem**, descrição e *preenchimento automático por IA*
- 🧠 **Questionário estilo carrossel** para personalização da experiência
- 👚 **Guarda-roupa virtual** organizado por categorias
- 👗 **Histórico de looks recentes**
- ☀️ **Sugestões de looks com IA** baseadas no clima, localização, data, hora e suas roupas cadastradas no sistema
- 🔔 **Lembretes diários** para gerar seu look automaticamente
- 📅 **Calendário de histórico** de sugestões
- 📊 **Métricas de uso sustentáveis** do guarda-roupa/looks gerados e recomendações de doação para peças recusadas +10 vezes

---

## 🛠️ Tecnologias Utilizadas

- **React Native**
- **Expo**
- **Firebase Auth**
- **AsyncStorage**
- **React Navigation (Stack / Native)**
- **Expo Image Picker**
- **Expo Notifications**
- **Expo Location**
- **Expo Image Manipulator**
- **Axios**
- **React Native Paper**
- **React Native Reanimated**
- **API da OpenAI** (gerar looks inteligentes, gerar imagens e preencher automaticamente as características das roupas)
- **Open-Meteo API** (clima atual + previsão por hora)
- **Maps.co Geocoding API** (nome da cidade a partir de coordenadas)

---

## 📂 Estrutura de Pastas

```
src/
├── assets/        # Imagens, ícones, ilustrações
├── components/    # Componentes reutilizáveis (NavBar, LookCard, etc.)
├── context/       # Contextos globais (ex: ThemeContext)
├── screens/       # Telas da aplicação (Home, Explore, Form, etc.)
├── services/      # Integrações externas (API, clima, etc.)
└── styles/        # Estilos globais ou separados por tela

```

---

## 🚀 Como Rodar o Projeto

Instale as dependências:

```bash
npm install
```

Inicie o projeto com Expo:

```bash
npx expo start
```

Abra no aplicativo do Expo no seu celular ou em um emulador.

---

## 📝 Licença

Este projeto é destinado a fins acadêmicos.