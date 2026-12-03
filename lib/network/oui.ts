/**
 * Base de données OUI intégrée pour la résolution Fabricant / Constructeur
 * basée sur les préfixes d'adresses MAC standards (IEEE OUI).
 */

const OUI_MAP: Record<string, string> = {
  // Apple
  "00:17:f2": "Apple, Inc.",
  "00:1c:b3": "Apple, Inc.",
  "00:1e:c2": "Apple, Inc.",
  "00:23:12": "Apple, Inc.",
  "00:25:00": "Apple, Inc.",
  "00:26:08": "Apple, Inc.",
  "00:26:4a": "Apple, Inc.",
  "00:26:bb": "Apple, Inc.",
  "04:0c:ce": "Apple, Inc.",
  "04:15:52": "Apple, Inc.",
  "04:48:9a": "Apple, Inc.",
  "04:db:56": "Apple, Inc.",
  "10:40:f3": "Apple, Inc.",
  "14:10:9f": "Apple, Inc.",
  "14:7d:da": "Apple, Inc.",
  "18:af:61": "Apple, Inc.",
  "28:cf:e9": "Apple, Inc.",
  "3c:07:54": "Apple, Inc.",
  "40:6c:8f": "Apple, Inc.",
  "7c:04:d0": "Apple, Inc.",
  "a4:83:e7": "Apple, Inc.",
  "ac:bc:32": "Apple, Inc.",
  "b8:78:26": "Apple, Inc.",
  "c8:2a:14": "Apple, Inc.",
  "dc:a9:04": "Apple, Inc.",
  "f0:18:98": "Apple, Inc.",
  "f4:5c:89": "Apple, Inc.",

  // Raspberry Pi
  "b8:27:eb": "Raspberry Pi Foundation",
  "dc:a6:32": "Raspberry Pi Trading Ltd",
  "e4:5f:01": "Raspberry Pi Trading Ltd",
  "28:cd:c1": "Raspberry Pi Ltd",
  "d8:3a:dd": "Raspberry Pi Trading Ltd",

  // Espressif (ESP32 / ESP8266 IoT)
  "18:fe:34": "Espressif Inc.",
  "24:0a:c4": "Espressif Inc.",
  "24:6f:28": "Espressif Inc.",
  "24:b2:de": "Espressif Inc.",
  "2c:3a:e8": "Espressif Inc.",
  "30:ae:a4": "Espressif Inc.",
  "3c:61:05": "Espressif Inc.",
  "3c:71:bf": "Espressif Inc.",
  "40:22:d8": "Espressif Inc.",
  "40:91:51": "Espressif Inc.",
  "48:27:e2": "Espressif Inc.",
  "54:5a:a6": "Espressif Inc.",
  "60:01:94": "Espressif Inc.",
  "68:c6:3a": "Espressif Inc.",
  "70:03:9f": "Espressif Inc.",
  "7c:df:a1": "Espressif Inc.",
  "80:7d:3a": "Espressif Inc.",
  "84:0d:8e": "Espressif Inc.",
  "84:cc:a8": "Espressif Inc.",
  "84:f3:eb": "Espressif Inc.",
  "94:b9:7e": "Espressif Inc.",
  "a0:20:a6": "Espressif Inc.",
  "a4:e5:7c": "Espressif Inc.",
  "ac:67:84": "Espressif Inc.",
  "b4:e6:2d": "Espressif Inc.",
  "c4:4f:33": "Espressif Inc.",
  "c8:2b:96": "Espressif Inc.",
  "cc:50:e3": "Espressif Inc.",
  "d8:bf:c0": "Espressif Inc.",
  "dc:4f:22": "Espressif Inc.",

  // Tuya Smart (IoT)
  "50:02:91": "Tuya Smart Inc.",
  "70:89:76": "Tuya Smart Inc.",
  "d8:1f:12": "Tuya Smart Inc.",

  // Intel
  "00:13:02": "Intel Corporate",
  "00:15:00": "Intel Corporate",
  "00:1b:21": "Intel Corporate",
  "00:1e:67": "Intel Corporate",
  "08:11:96": "Intel Corporate",
  "28:95:29": "Intel Corporate",
  "34:13:e8": "Intel Corporate",
  "3c:fd:fe": "Intel Corporate",
  "48:51:c5": "Intel Corporate",
  "4c:79:6e": "Intel Corporate",
  "5c:87:9c": "Intel Corporate",
  "68:05:ca": "Intel Corporate",
  "80:86:f2": "Intel Corporate",
  "8c:8d:28": "Intel Corporate",
  "a4:4e:31": "Intel Corporate",
  "c8:5b:76": "Intel Corporate",
  "e8:b1:fc": "Intel Corporate",

  // Samsung
  "00:12:fb": "Samsung Electronics",
  "00:1a:8a": "Samsung Electronics",
  "08:08:c2": "Samsung Electronics",
  "14:49:e0": "Samsung Electronics",
  "18:4f:32": "Samsung Electronics",
  "2c:44:01": "Samsung Electronics",
  "34:23:ba": "Samsung Electronics",
  "40:40:a7": "Samsung Electronics",
  "50:01:d9": "Samsung Electronics",
  "60:6c:66": "Samsung Electronics",
  "78:47:1d": "Samsung Electronics",
  "88:36:5f": "Samsung Electronics",
  "94:b1:0a": "Samsung Electronics",
  "ac:5f:3e": "Samsung Electronics",
  "c4:73:1e": "Samsung Electronics",
  "e4:7c:f9": "Samsung Electronics",

  // Google
  "00:1a:11": "Google, Inc.",
  "3c:5a:37": "Google, Inc.",
  "48:d6:d5": "Google, Inc.",
  "54:60:09": "Google, Inc.",
  "70:ee:50": "Google, Inc.",
  "94:eb:2c": "Google, Inc.",
  "a4:77:33": "Google, Inc.",
  "d8:6c:63": "Google, Inc.",
  "f4:03:04": "Google, Inc.",
  "f8:8f:12": "Google, Inc.",

  // TP-Link
  "00:27:19": "TP-Link Corporation",
  "14:cc:20": "TP-Link Corporation",
  "1c:3b:f3": "TP-Link Corporation",
  "30:de:4b": "TP-Link Corporation",
  "50:c7:bf": "TP-Link Corporation",
  "60:32:b1": "TP-Link Corporation",
  "70:4f:57": "TP-Link Corporation",
  "74:da:88": "TP-Link Corporation",
  "90:9a:4a": "TP-Link Corporation",
  "98:48:27": "TP-Link Corporation",
  "a0:f3:c1": "TP-Link Corporation",
  "b0:4e:26": "TP-Link Corporation",
  "c0:06:c3": "TP-Link Corporation",
  "c4:6e:1f": "TP-Link Corporation",
  "c4:e9:84": "TP-Link Corporation",
  "d8:0d:17": "TP-Link Corporation",
  "e8:48:b8": "TP-Link Corporation",

  // Netgear
  "00:14:6c": "Netgear",
  "00:1e:2a": "Netgear",
  "00:26:f2": "Netgear",
  "20:e5:2a": "Netgear",
  "28:80:88": "Netgear",
  "84:1b:5e": "Netgear",
  "9c:3d:cf": "Netgear",
  "a0:40:a0": "Netgear",

  // Huawei
  "00:1e:10": "Huawei Technologies",
  "04:25:28": "Huawei Technologies",
  "10:1b:54": "Huawei Technologies",
  "20:08:89": "Huawei Technologies",
  "48:46:fb": "Huawei Technologies",
  "70:8a:09": "Huawei Technologies",
  "80:b6:86": "Huawei Technologies",
  "9c:28:40": "Huawei Technologies",
  "f4:55:9c": "Huawei Technologies",

  // Xiaomi
  "00:ec:0a": "Xiaomi Communications",
  "18:59:36": "Xiaomi Communications",
  "28:6c:07": "Xiaomi Communications",
  "34:80:0d": "Xiaomi Communications",
  "50:64:2b": "Xiaomi Communications",
  "64:09:80": "Xiaomi Communications",
  "74:23:44": "Xiaomi Communications",
  "7c:49:eb": "Xiaomi Communications",
  "a4:c1:38": "Xiaomi Communications",
  "d4:97:0b": "Xiaomi Communications",

  // Cisco / Meraki
  "00:00:0c": "Cisco Systems",
  "00:01:42": "Cisco Systems",
  "00:04:4d": "Cisco Systems",
  "00:18:ba": "Cisco Systems",
  "00:26:98": "Cisco Systems",
  "34:bd:c8": "Cisco Systems",
  "e0:ac:cb": "Cisco Meraki",

  // Amazon
  "00:fc:8b": "Amazon Technologies Inc.",
  "38:f7:3d": "Amazon Technologies Inc.",
  "40:b4:cd": "Amazon Technologies Inc.",
  "44:65:0d": "Amazon Technologies Inc.",
  "68:54:fd": "Amazon Technologies Inc.",
  "74:c2:46": "Amazon Technologies Inc.",
  "ac:63:be": "Amazon Technologies Inc.",
  "f0:f0:02": "Amazon Technologies Inc.",

  // Sony / PlayStation
  "00:04:1f": "Sony Interactive Entertainment",
  "00:1d:0d": "Sony Interactive Entertainment",
  "70:9e:29": "Sony Interactive Entertainment",
  "a8:e3:ee": "Sony Corporation",

  // Dell & HP
  "00:14:22": "Dell Inc.",
  "18:66:da": "Dell Inc.",
  "ec:f4:bb": "Dell Inc.",
  "00:1e:0b": "HP Inc.",
  "3c:d9:2b": "HP Inc.",
  "9c:b6:54": "HP Inc.",

  // Ubiquiti Networks
  "00:27:22": "Ubiquiti Networks",
  "24:a4:3c": "Ubiquiti Networks",
  "44:d9:e7": "Ubiquiti Networks",
  "74:83:c2": "Ubiquiti Networks",
  "b4:fb:e4": "Ubiquiti Networks",
  "e0:63:da": "Ubiquiti Networks",
  "f0:9f:c2": "Ubiquiti Networks",
}

export function lookupVendor(mac: string): string {
  if (!mac) return "Inconnu"
  const cleanMac = mac.toLowerCase().replace(/[^0-9a-f]/g, "")
  if (cleanMac.length < 6) return "Inconnu"

  // Check 3 bytes (OUI standard)
  const prefix = `${cleanMac.slice(0, 2)}:${cleanMac.slice(2, 4)}:${cleanMac.slice(4, 6)}`
  if (OUI_MAP[prefix]) {
    return OUI_MAP[prefix]
  }

  // Detect randomized / private MAC addresses (bit 1 of first byte = 1)
  const firstByte = parseInt(cleanMac.slice(0, 2), 16)
  if (!isNaN(firstByte) && (firstByte & 0x02) !== 0) {
    return "Adresse MAC aléatoire (Privée / iOS / Android)"
  }

  return "Périphérique générique"
}
