// Re-pin to a diagnostic CA at /data/local/tmp/cert-der.crt.
Java.perform(function () {
  var CertificateFactory = Java.use("java.security.cert.CertificateFactory");
  var FileInputStream = Java.use("java.io.FileInputStream");
  var BufferedInputStream = Java.use("java.io.BufferedInputStream");
  var KeyStore = Java.use("java.security.KeyStore");
  var TrustManagerFactory = Java.use("javax.net.ssl.TrustManagerFactory");
  var SSLContext = Java.use("javax.net.ssl.SSLContext");

  // Parse the diagnostic CA certificate.
  var cf = CertificateFactory.getInstance("X.509");
  var inStream = BufferedInputStream.$new(FileInputStream.$new("/data/local/tmp/cert-der.crt"));
  var ca = cf.generateCertificate(inStream);
  inStream.close();
  console.log("[+] CA: " + ca.getSubjectDN());

  // Build a trust manager that trusts only the diagnostic CA.
  var keyStore = KeyStore.getInstance(KeyStore.getDefaultType());
  keyStore.load(null, null);
  keyStore.setCertificateEntry("ca", ca);

  var tmf = TrustManagerFactory.getInstance(TrustManagerFactory.getDefaultAlgorithm());
  tmf.init(keyStore);
  var trustManagers = tmf.getTrustManagers();

  // Replace the app's trust managers whenever SSLContext.init is called.
  SSLContext.init.overload(
    "[Ljavax.net.ssl.KeyManager;",
    "[Ljavax.net.ssl.TrustManager;",
    "java.security.SecureRandom"
  ).implementation = function (km, tm, sr) {
    console.log("[*] SSLContext.init hooked");
    this.init(km, trustManagers, sr);
  };
});
