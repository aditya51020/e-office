// This utility simulates a local emSigner / DSC Token bridge.
// In reality, it would make HTTP calls to http://127.0.0.1:1645 (the USB bridge port).
// Since we are mocking the USB token for this demonstration, it uses WebCrypto to formulate an exact replication of a DSC response.

export const simulateLocalDSCBridge = async (documentHash: string): Promise<{
    signedHash: string;
    certificateInfo: Record<string, string>;
  }> => {
    return new Promise((resolve, reject) => {
      // Simulate physical token reading delay
      setTimeout(async () => {
        try {
          // Generate a real cryptographic RSA key pair in the browser to act as our DSC Certificate
          const keyPair = await window.crypto.subtle.generateKey(
            {
              name: 'RSASSA-PKCS1-v1_5',
              modulusLength: 2048,
              publicExponent: new Uint8Array([1, 0, 1]),
              hash: 'SHA-256',
            },
            true,
            ['sign', 'verify']
          );
  
          // The hash we get from the backend is HEX. WebCrypto needs ArrayBuffer.
          // Convert hex to ArrayBuffer
          const matchedHex = documentHash.match(/.{1,2}/g);
          if (!matchedHex) throw new Error("Invalid Hash format");
          const hashBuffer = new Uint8Array(matchedHex.map(byte => parseInt(byte, 16))).buffer;
  
          // Sign it with our private key (simulating the USB Token operation)
          const signatureBuffer = await window.crypto.subtle.sign(
            'RSASSA-PKCS1-v1_5',
            keyPair.privateKey,
            hashBuffer
          );
  
          // Convert signature back to hex string
          const signedArray = Array.from(new Uint8Array(signatureBuffer));
          const signedHashHex = signedArray.map(b => b.toString(16).padStart(2, '0')).join('');
  
          // Export the Public Key to simulate a standard X.509 Certificate payload
          const exportedPublicKey = await window.crypto.subtle.exportKey('spki', keyPair.publicKey);
          const exportedPublicArray = Array.from(new Uint8Array(exportedPublicKey));
          const publicKeyBase64 = btoa(String.fromCharCode.apply(null, exportedPublicArray));
  
          resolve({
            signedHash: signedHashHex,
            certificateInfo: {
              issuer: 'eMudhra CA 2026 (Simulated)',
              validityStart: new Date().toISOString(),
              validityEnd: new Date(Date.now() + 31536000000).toISOString(), // +1 year
              publicKeyPem: `-----BEGIN PUBLIC KEY-----\n${publicKeyBase64}\n-----END PUBLIC KEY-----`,
              owner: 'Authorized Officer USB Token',
            }
          });
        } catch (error) {
          reject(error);
        }
      }, 1500); // 1.5 seconds delay mimicking token PIN entry & cryptographic generation
    });
  };
