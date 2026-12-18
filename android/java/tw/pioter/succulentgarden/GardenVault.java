package tw.pioter.succulentgarden;

import android.content.Context;
import android.content.pm.PackageManager;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.AtomicFile;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyFactory;
import java.security.KeyPairGenerator;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.SecureRandom;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.X509EncodedKeySpec;
import java.util.Collections;
import java.util.Locale;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

/**
 * The rulebook owns plaintext. No backup agent, DOM or rendering page has the
 * keys. New wallet generations retire the key that opened pre-spend snapshots.
 * Only this application's private aliases and backup-excluded files are used.
 */
final class GardenVault {
    private static final String KS = "AndroidKeyStore";
    private static final String FAMILY = "succulent.solo.v1.";
    private static final String SIGNER = "succulent.handoff.v1";
    private static final String CIPHER = "AES/GCM/NoPadding";
    private static final int MAGIC = 0x53475631, MOVE = 0x53475632;
    private static final int LIMIT = 12 * 1024 * 1024;
    private static final int HEADER = 4 + 8 + 8;
    private static final int IV = 12;
    private final AtomicFile main;
    private final AtomicFile mirror;
    private final AtomicFile stamp;
    private final byte[] scope;
    private KeyStore keys;

    private byte[] installIdentity;

    @SuppressWarnings("deprecation")
    void verifyApplication(Context context) throws Exception {
        PackageManager pm = context.getPackageManager();
        String name = context.getPackageName();
        android.content.pm.Signature[] signers;
        if (Build.VERSION.SDK_INT >= 28) {
            PackageInfo info = pm.getPackageInfo(name, PackageManager.GET_SIGNING_CERTIFICATES);
            require(info.signingInfo != null && !info.signingInfo.hasMultipleSigners());
            // The first verified signer survives a legitimate Android signing key rotation.
            signers = info.signingInfo.getSigningCertificateHistory();
        } else {
            signers = pm.getPackageInfo(name, PackageManager.GET_SIGNATURES).signatures;
            require(signers != null && signers.length == 1);
        }
        require(signers != null && signers.length > 0);
        byte[] lineage = signers[0].toByteArray();
        if (!BuildConfig.STORE_RELEASE || !BuildConfig.APP_CERT.isEmpty()) {
            require(BuildConfig.APP_CERT.equals(digestHex(lineage)));
        }
        if (BuildConfig.STORE_RELEASE) {
            verifyStoreAssets(context);
            installIdentity = MessageDigest.getInstance("SHA-256").digest(lineage);
        }
        try (InputStream in = context.getAssets().open("keeper.js")) {
            require(BuildConfig.RULES_HASH.equals(digestHex(readLimited(in))));
        }
    }

    private static void verifyStoreAssets(Context context) throws Exception {
        java.util.Base64.Decoder decoder = java.util.Base64.getDecoder();
        Signature signature = Signature.getInstance("SHA256withRSA");
        signature.initVerify(KeyFactory.getInstance("RSA").generatePublic(
                new X509EncodedKeySpec(decoder.decode(BuildConfig.STORE_KEY))));
        StringBuilder manifest = new StringBuilder("garden-play-assets-v1\n")
                .append(context.getPackageName()).append('\n').append(BuildConfig.VERSION_CODE).append('\n');
        for (String asset : BuildConfig.STORE_FILES.split(",")) {
            try (InputStream in = context.getAssets().open(asset)) {
                manifest.append(asset).append('\n').append(digestHex(readLimited(in))).append('\n');
            }
        }
        signature.update(manifest.toString().getBytes(StandardCharsets.UTF_8));
        require(signature.verify(decoder.decode(BuildConfig.STORE_SIGNATURE)));
    }

    private void bind(Cipher cipher, int purpose) throws GeneralSecurityException {
        cipher.updateAAD(scope);
        // Explicit handoffs remain portable across installations, unlike the local wallet.
        if (BuildConfig.STORE_RELEASE && purpose != 3) {
            require(installIdentity != null);
            cipher.updateAAD(installIdentity);
        }
        cipher.updateAAD(new byte[]{(byte) purpose});
    }

    GardenVault(Context context) {
        File dir = new File(context.getNoBackupFilesDir(), "greenhouse-v1");
        main = new AtomicFile(new File(dir, "garden.bin"));
        mirror = new AtomicFile(new File(dir, "safety.bin"));
        stamp = new AtomicFile(new File(dir, "head.bin"));
        scope = ("garden/1/" + context.getPackageName()).getBytes(StandardCharsets.UTF_8);
    }
    static final class Record {
        final long step;
        final long generation;
        final String clear;
        final byte[] envelope;
        Record(long step, long generation, String clear, byte[] envelope) {
            this.step = step;
            this.generation = generation;
            this.clear = clear;
            this.envelope = envelope;
        }
    }
    private KeyStore keys() throws Exception {
        if (keys == null) {
            KeyStore k = KeyStore.getInstance(KS);
            k.load(null);
            keys = k;
        }
        return keys;
    }
    private static void require(boolean ok) throws GeneralSecurityException {
        if (!ok) throw new GeneralSecurityException("The checkpoint could not be verified");
    }
    private SecretKey makeKey(long generation) throws Exception {
        String name = FAMILY + generation;
        if (keys().containsAlias(name)) return (SecretKey) keys().getKey(name, null);
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, KS);
        g.init(new KeyGenParameterSpec.Builder(name,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256).setRandomizedEncryptionRequired(true).build());
        return g.generateKey();
    }
    private byte[] wrap(SecretKey key, int purpose, byte[] header, byte[] clear) throws Exception {
        Cipher c = Cipher.getInstance(CIPHER);
        c.init(Cipher.ENCRYPT_MODE, key); // A new, provider-generated IV for every record
        bind(c, purpose);
        c.updateAAD(header);
        byte[] iv = c.getIV();
        require(iv.length == IV);
        byte[] body = c.doFinal(clear);
        return ByteBuffer.allocate(header.length + IV + body.length).put(header).put(iv).put(body).array();
    }
    private byte[] unwrap(SecretKey key, int purpose, int header, byte[] input) throws Exception {
        require(key != null && input.length >= header + IV + 16 && input.length <= LIMIT);
        Cipher c = Cipher.getInstance(CIPHER);
        c.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, input, header, IV));
        bind(c, purpose);
        c.updateAAD(input, 0, header);
        return c.doFinal(input, header + IV, input.length - header - IV);
    }
    static byte[] readLimited(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] chunk = new byte[8192];
        for (int count; (count = in.read(chunk)) != -1;) {
            if (out.size() + count > LIMIT) throw new IOException("File too large");
            out.write(chunk, 0, count);
        }
        return out.toByteArray();
    }
    private static byte[] bytes(AtomicFile file) throws IOException {
        try (InputStream in = file.openRead()) { return readLimited(in); }
    }
    private static void write(AtomicFile file, byte[] data) throws IOException {
        FileOutputStream out = file.startWrite();
        try {
            out.write(data);
            out.getFD().sync();
            file.finishWrite(out);
        } catch (IOException | RuntimeException e) {
            file.failWrite(out);
            throw e;
        }
    }
    private Record unpack(AtomicFile file, int purpose) throws Exception {
        byte[] data = bytes(file);
        require(data.length >= HEADER + IV + 16);
        ByteBuffer b = ByteBuffer.wrap(data);
        require(b.getInt() == MAGIC);
        long step = b.getLong(), generation = b.getLong();
        require(step > 0 && generation > 0 && generation <= step);
        SecretKey key = (SecretKey) keys().getKey(FAMILY + generation, null);
        byte[] clear = unwrap(key, purpose, HEADER, data);
        return new Record(step, generation, new String(clear, StandardCharsets.UTF_8), data);
    }
    private Record tryRead(AtomicFile file, int purpose) {
        try { return unpack(file, purpose); }
        catch (Exception e) { return null; }
    }
    private static boolean exists(AtomicFile f) {
        return f.getBaseFile().isFile() || new File(f.getBaseFile().getPath() + ".bak").isFile();
    }
    private void retireKeys(long generation) throws Exception {
        for (String alias : Collections.list(keys().aliases())) {
            if (!alias.startsWith(FAMILY)) continue;
            String number = alias.substring(FAMILY.length());
            if (number.matches("[0-9]{1,18}") && Long.parseLong(number) < generation)
                keys().deleteEntry(alias);
        }
    }
    private void checkpoint(long step, long generation, byte[] sealed) throws Exception {
        byte[] header = ByteBuffer.allocate(HEADER).putInt(MAGIC).putLong(step).putLong(generation).array();
        SecretKey key = (SecretKey) keys().getKey(FAMILY + generation, null);
        require(key != null);
        write(stamp, wrap(key, 2, header, digestHex(sealed).getBytes(StandardCharsets.UTF_8)));
    }
    // Called from the app's single persistence thread. Either full copy can
    // finish an interrupted checkpoint. A good but older file is not a recovery.
    Record load() throws Exception {
        if (!exists(main) && !exists(mirror) && !exists(stamp)) {
            for (String name : Collections.list(keys().aliases()))
                require(!name.startsWith(FAMILY));
            return null;
        }
        Record high = tryRead(stamp, 2), a = tryRead(main, 1), b = tryRead(mirror, 1);
        Record best = a == null || b != null && a.step < b.step ? b : a;
        require(best != null);
        if (high != null) {
            require(best.step >= high.step && best.generation >= high.generation);
            if (best.step == high.step) require(high.clear.equals(digestHex(best.envelope)));
        } else {
            require(!exists(stamp) || (a != null && b != null &&
                    MessageDigest.isEqual(a.envelope, b.envelope)));
        }
        if (a == null || a.step < best.step) write(main, best.envelope);
        if (b == null || b.step < best.step) write(mirror, best.envelope);
        if (high == null || high.step < best.step) checkpoint(best.step, best.generation, best.envelope);
        retireKeys(best.generation);
        return best;
    }
    Record commit(Record previous, long step, boolean rotate, String clear) throws Exception {
        require(previous == null ? step > 0 : step == previous.step + 1);
        long generation = previous == null || rotate ? step : previous.generation;
        byte[] header = ByteBuffer.allocate(HEADER).putInt(MAGIC).putLong(step).putLong(generation).array();
        byte[] payload = clear.getBytes(StandardCharsets.UTF_8);
        require(payload.length > 0 && payload.length < LIMIT - 2048);
        byte[] sealed = wrap(makeKey(generation), 1, header, payload);
        write(main, sealed);
        write(mirror, sealed);
        checkpoint(step, generation, sealed);
        if (rotate) retireKeys(generation);
        return new Record(step, generation, clear, sealed);
    }

    private static String hex(byte[] input) {
        StringBuilder out = new StringBuilder(input.length * 2);
        for (byte v : input) out.append(String.format(Locale.ROOT, "%02x", v & 255));
        return out.toString();
    }
    static String digestHex(byte[] input) throws GeneralSecurityException {
        return hex(MessageDigest.getInstance("SHA-256").digest(input));
    }
    private void ensureSigner() throws Exception {
        if (keys().containsAlias(SIGNER)) return;
        KeyPairGenerator g = KeyPairGenerator.getInstance(KeyProperties.KEY_ALGORITHM_EC, KS);
        g.initialize(new KeyGenParameterSpec.Builder(SIGNER,
                KeyProperties.PURPOSE_SIGN | KeyProperties.PURPOSE_VERIFY)
                .setAlgorithmParameterSpec(new ECGenParameterSpec("secp256r1"))
                .setDigests(KeyProperties.DIGEST_SHA256).build());
        g.generateKeyPair();
    }
    private static SecretKey transferKey(byte[] secret) throws Exception {
        return new SecretKeySpec(MessageDigest.getInstance("SHA-256").digest(secret), "AES");
    }
    static final class Handoff {
        final String code;
        final byte[] bytes;
        Handoff(String code, byte[] bytes) { this.code = code; this.bytes = bytes; }
    }
    // A high-entropy, one-file key is shown only after Android confirms writing
    // the file. Key material for opening the live vault is never exported.
    Handoff archive(Record record) throws Exception {
        require(record != null);
        ensureSigner();
        byte[] secret = new byte[20];
        new SecureRandom().nextBytes(secret);
        byte[] publicKey = keys().getCertificate(SIGNER).getPublicKey().getEncoded();
        byte[] sealed = wrap(transferKey(secret), 3, ByteBuffer.allocate(4).putInt(MOVE).array(),
                record.clear.getBytes(StandardCharsets.UTF_8));
        Signature signer = Signature.getInstance("SHA256withECDSA");
        signer.initSign((PrivateKey) keys().getKey(SIGNER, null));
        signer.update(scope);
        signer.update(sealed);
        byte[] signature = signer.sign();
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (DataOutputStream data = new DataOutputStream(out)) {
            data.writeShort(publicKey.length); data.write(publicKey);
            data.writeShort(signature.length); data.write(signature); data.write(sealed);
        }
        return new Handoff(hex(secret).replaceAll("(.{5})(?!$)", "$1-"), out.toByteArray());
    }
    // Offline first-contact signature, not remote attestation. Only a fresh
    // installation may accept a transfer. Never merge funds or restore in place.
    String openHandoff(byte[] bytes, String code) throws Exception {
        require(load() == null);
        String raw = code.replaceAll("[\\s-]", "");
        require(raw.matches("[0-9a-fA-F]{40}"));
        byte[] secret = new byte[20];
        for (int i = 0; i < secret.length; i++)
            secret[i] = (byte) Integer.parseInt(raw.substring(i * 2, i * 2 + 2), 16);
        try (DataInputStream in = new DataInputStream(new ByteArrayInputStream(bytes))) {
            int n = in.readUnsignedShort(); require(n > 0 && n < 256);
            byte[] pub = new byte[n]; in.readFully(pub);
            n = in.readUnsignedShort(); require(n > 0 && n < 128);
            byte[] sig = new byte[n]; in.readFully(sig);
            byte[] sealed = readLimited(in);
            require(sealed.length >= 32 && ByteBuffer.wrap(sealed).getInt() == MOVE);
            Signature verifier = Signature.getInstance("SHA256withECDSA");
            verifier.initVerify(KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(pub)));
            verifier.update(scope);
            verifier.update(sealed);
            require(verifier.verify(sig));
            return new String(unwrap(transferKey(secret), 3, 4, sealed), StandardCharsets.UTF_8);
        }
    }
}
