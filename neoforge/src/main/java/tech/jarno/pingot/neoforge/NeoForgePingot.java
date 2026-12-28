package tech.jarno.pingot.neoforge;

import net.minecraft.core.registries.Registries;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.event.BuildCreativeModeTabContentsEvent;
import net.neoforged.neoforge.registries.DeferredRegister;
import tech.jarno.pingot.PingotFood;
import tech.jarno.pingot.PingotItem;

@Mod(PingotFood.MOD_ID)
public class NeoForgePingot {

    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(Registries.ITEM, PingotFood.MOD_ID);

    public NeoForgePingot(IEventBus modEventBus) {
        for (PingotFood food : PingotFood.values()) {
            ITEMS.register(food.id(), () -> new PingotItem(food));
        }
        ITEMS.register(modEventBus);
        modEventBus.addListener(this::onBuildCreativeModeTabContents);
    }

    private void onBuildCreativeModeTabContents(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.FOOD_AND_DRINKS) {
            ITEMS.getEntries().forEach(item -> event.accept(item.get()));
        }
    }
}
