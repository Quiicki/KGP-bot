# Automatyczna hierarchia Discord (Discord.js)

Bot aktualizuje jedną wiadomość, gdy ktoś dostanie/straci skonfigurowaną rangę albo dołączy/opuści serwer.

## 1. Utwórz aplikację bota
1. Otwórz https://discord.com/developers/applications
2. New Application → Bot → Add Bot.
3. Skopiuj token bota. **Nie wysyłaj go nikomu i nie publikuj na GitHubie.**
4. W zakładce Bot włącz **Server Members Intent**.
5. OAuth2 → URL Generator: zaznacz `bot`, a w uprawnieniach bota: `View Channels`, `Send Messages`, `Embed Links`, `Read Message History`.
6. Otwórz wygenerowany link i dodaj bota na swój serwer. Ustaw jego rolę odpowiednio wysoko, jeśli będzie potrzebował widzieć członków/rangi.

## 2. Skonfiguruj rangi
1. W Discordzie włącz Ustawienia użytkownika → Zaawansowane → Tryb dewelopera.
2. Kliknij prawym przyciskiem każdą rangę → Kopiuj identyfikator.
3. W `config/roles.json` zamień każde `ID_RANGI_...` na prawdziwe ID rangi.
4. Usuń sekcje/rangi, których nie używasz. Kolejność w pliku jest kolejnością na liście.

## 3. Uruchomienie lokalne / hosting
Wymagany Node.js 20 lub nowszy.

```bash
npm install
cp .env.example .env
```

Uzupełnij `.env`:
- `DISCORD_TOKEN` — token bota
- `GUILD_ID` — ID serwera
- `CHANNEL_ID` — ID kanału, gdzie ma być hierarchia
- `MESSAGE_ID` — zostaw puste przy pierwszym uruchomieniu

Następnie:
```bash
npm start
```
Przy pierwszym uruchomieniu bot wyśle wiadomość i wypisze jej ID w logach. Skopiuj to ID do `MESSAGE_ID` w zmiennych środowiskowych hostingu i uruchom ponownie. Od tej pory będzie edytował tę samą wiadomość.

## 4. Ważne
- Bot musi mieć włączony `Server Members Intent` w Developer Portal.
- Bot potrzebuje `View Channel`, `Send Messages`, `Embed Links` i `Read Message History`.
- Bot nie nadaje ani nie odbiera rang — tylko odczytuje role i publikuje listę.
- Discord ogranicza długość embedów; projekt dzieli długą listę na kilka embedów w jednej wiadomości.
- Przy bardzo dużych serwerach pełne pobieranie członków po każdej zmianie może potrwać.
- Nie wpisuj tokenu do `roles.json`, kodu ani publicznego repozytorium.
