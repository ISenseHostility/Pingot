package tech.jarno.pingot.fabric;

import net.fabricmc.api.ModInitializer;
import net.minecraft.core.Registry;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.item.Item;
import tech.jarno.pingot.PingotFood;
import tech.jarno.pingot.PingotItem;

public class FabricPingot implements ModInitializer {

    @Override
    public void onInitialize() {
        PingotFood[] foods = PingotFood.values();
        Item[] items = new Item[foods.length];
        for (int i = 0; i < foods.length; i++) {
            items[i] = Registry.register(BuiltInRegistries.ITEM, PingotItem.key(foods[i]), new PingotItem(foods[i]));
        }
        FabricCreativeTab.addToFoodAndDrinks(items);
    }
}
