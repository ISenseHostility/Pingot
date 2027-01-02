package tech.jarno.pingot;

/**
 * The foods this mod adds. Everything that doesn't depend on the Minecraft version is in here; each version's
 * {@code PingotItem} turns it into an item.
 */
public enum PingotFood {

    PINGOT("pingot", 5, 0.6F),
    COOKED_PINGOT("cooked_pingot", 9, 1.6F);

    /** The mod ID. It's {@code pingot_mod} since the first release, so existing worlds keep their pingots. */
    public static final String MOD_ID = "pingot_mod";

    /** The sound of eating one, without the mod ID. What you hear is in {@code sounds.json}. */
    public static final String EAT_SOUND = "item.pingot.eat";

    private final String id;
    private final int nutrition;
    private final float saturationModifier;

    PingotFood(String id, int nutrition, float saturationModifier) {
        this.id = id;
        this.nutrition = nutrition;
        this.saturationModifier = saturationModifier;
    }

    /** The item's name in the registry, without the mod ID. */
    public String id() {
        return id;
    }

    /** Hunger points it restores; two points are one drumstick. */
    public int nutrition() {
        return nutrition;
    }

    /** Saturation it restores is nutrition &times; this &times; 2. */
    public float saturationModifier() {
        return saturationModifier;
    }

    public String tooltipKey() {
        return "item." + MOD_ID + "." + id + ".tooltip";
    }
}
