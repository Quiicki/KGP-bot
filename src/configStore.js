const { loadConfig } = require("./configLoader");

const store = {
  botRoles: null,
  roles: null,
  meta: {
    botRolesSource: null,
    rolesSource: null,
    updatedAt: null,
  },
};

async function refreshConfigs(options = {}) {
  const [botRolesRes, rolesRes] = await Promise.all([
    loadConfig("bot-roles", options),
    loadConfig("roles", options),
  ]);

  store.botRoles = botRolesRes.data;
  store.roles = rolesRes.data;
  store.meta = {
    botRolesSource: botRolesRes.source,
    rolesSource: rolesRes.source,
    updatedAt: new Date().toISOString(),
  };

  return store.meta;
}

function getConfigs() {
  if (!store.botRoles || !store.roles) {
    throw new Error("Konfiguracja nie została jeszcze załadowana. Wywołaj refreshConfigs().");
  }
  return { botRoles: store.botRoles, roles: store.roles };
}

function getConfigMeta() {
  return { ...store.meta };
}

module.exports = {
  refreshConfigs,
  getConfigs,
  getConfigMeta,
  store,
};
