package tech.jarno.pingot.forge;

import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import tech.jarno.pingot.PingotFood;
import tech.jarno.pingot.PingotItem;

@Mod(PingotFood.MOD_ID)
public class ForgePingot {

    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, PingotFood.MOD_ID);

    public ForgePingot(FMLJavaModLoadingContext context) {
        for (PingotFood food : PingotFood.values()) {
            ITEMS.register(food.id(), () -> new PingotItem(food));
        }
        ITEMS.register(context.getModBusGroup());
        BuildCreativeModeTabContentsEvent.BUS.addListener(ForgePingot::onBuildCreativeModeTabContents);
    }

    private static void onBuildCreativeModeTabContents(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.FOOD_AND_DRINKS) {
            ITEMS.getEntries().forEach(event::accept);
        }
    }
}
