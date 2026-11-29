/**
 * IPC (1860) <-> BNS (2023) Bi-directional Crosswalk Map
 * Indian Patent CRI Specification: System Component 2
 * 
 * Provides deterministic O(1) translation between repealed Indian Penal Code provisions
 * and the newly enacted Bharatiya Nyaya Sanhita, 2023 (Act No. 45 of 2023).
 */

export const IPC_TO_BNS_MAP = {
  "300": { bnsId: "BNS_103_1", bnsSection: "103(1)", offense: "Murder" },
  "302": { bnsId: "BNS_103_1", bnsSection: "103(1)", offense: "Murder" },
  "307": { bnsId: "BNS_109", bnsSection: "109", offense: "Attempt to Murder" },
  "304A": { bnsId: "BNS_106_1", bnsSection: "106(1)", offense: "Causing death by negligence / rash driving" },
  "323": { bnsId: "BNS_115", bnsSection: "115", offense: "Voluntarily causing hurt" },
  "325": { bnsId: "BNS_117", bnsSection: "117", offense: "Voluntarily causing grievous hurt" },
  "375": { bnsId: "BNS_64", bnsSection: "64", offense: "Rape" },
  "376": { bnsId: "BNS_64", bnsSection: "64", offense: "Punishment for rape" },
  "498A": { bnsId: "BNS_85", bnsSection: "85", offense: "Cruelty by husband or relatives" },
  "304B": { bnsId: "BNS_79", bnsSection: "79", offense: "Dowry death" },
  "354": { bnsId: "BNS_74", bnsSection: "74", offense: "Assault / criminal force to woman with intent to outrage modesty" },
  "378": { bnsId: "BNS_303_2", bnsSection: "303(2)", offense: "Theft" },
  "379": { bnsId: "BNS_303_2", bnsSection: "303(2)", offense: "Punishment for theft" },
  "390": { bnsId: "BNS_304", bnsSection: "304", offense: "Snatching (New specialized offense under BNS)" },
  "383": { bnsId: "BNS_308", bnsSection: "308", offense: "Extortion" },
  "384": { bnsId: "BNS_308", bnsSection: "308", offense: "Punishment for extortion" },
  "405": { bnsId: "BNS_316", bnsSection: "316", offense: "Criminal breach of trust" },
  "406": { bnsId: "BNS_316", bnsSection: "316", offense: "Punishment for criminal breach of trust" },
  "415": { bnsId: "BNS_318_2", bnsSection: "318(2)", offense: "Cheating" },
  "417": { bnsId: "BNS_318_2", bnsSection: "318(2)", offense: "Punishment for simple cheating" },
  "420": { bnsId: "BNS_318_4", bnsSection: "318(4)", offense: "Cheating and dishonestly inducing delivery of property" },
  "463": { bnsId: "BNS_336_3", bnsSection: "336(3)", offense: "Forgery" },
  "465": { bnsId: "BNS_336_3", bnsSection: "336(3)", offense: "Punishment for forgery" },
  "499": { bnsId: "BNS_356", bnsSection: "356", offense: "Defamation" },
  "500": { bnsId: "BNS_356", bnsSection: "356", offense: "Punishment for defamation" },
  "503": { bnsId: "BNS_351_2", bnsSection: "351(2)", offense: "Criminal intimidation" },
  "506": { bnsId: "BNS_351_2", bnsSection: "351(2)", offense: "Punishment for criminal intimidation" },
  "124A": { bnsId: "BNS_152", bnsSection: "152", offense: "Act endangering sovereignty, unity and integrity of India (Repealed sedition)" }
};

export class CrosswalkEngine {
  /**
   * Translates an IPC section string (e.g., '420', '302') to BNS section
   * @param {string} ipcSection 
   * @returns {Object|null}
   */
  translateIpc(ipcSection) {
    const clean = String(ipcSection).replace(/[^0-9A-Za-z]/g, '').toUpperCase();
    return IPC_TO_BNS_MAP[clean] || null;
  }

  /**
   * Resolves any list of legacy IPC references detected in query
   * @param {string[]} legacyIpcList 
   * @returns {Array}
   */
  resolveAll(legacyIpcList) {
    const resolved = [];
    for (const ipc of legacyIpcList) {
      const match = this.translateIpc(ipc);
      if (match) {
        resolved.push({
          legacyIpc: ipc,
          ...match
        });
      }
    }
    return resolved;
  }
}

export const crosswalk = new CrosswalkEngine();
