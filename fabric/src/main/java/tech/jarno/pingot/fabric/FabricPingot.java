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
        for (PingotFood food : PingotFood.values()) {
            Item item = Registry.register(BuiltInRegistries.ITEM, PingotItem.key(food), new PingotItem(food));
            FabricCreativeTab.addToFoodAndDrinks(item);
        }
    }
}
