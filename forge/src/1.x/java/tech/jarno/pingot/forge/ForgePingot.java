package tech.jarno.pingot.forge;

import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;
import tech.jarno.pingot.PingotFood;
import tech.jarno.pingot.PingotItem;

@Mod(PingotFood.MOD_ID)
public class ForgePingot {

    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, PingotFood.MOD_ID);

    // Newer Forge versions can pass the loading context to the constructor, but NeoForge for 1.20.1 can't
    @SuppressWarnings("removal")
    public ForgePingot() {
        IEventBus modEventBus = FMLJavaModLoadingContext.get().getModEventBus();
        for (PingotFood food : PingotFood.values()) {
            ITEMS.register(food.id(), () -> new PingotItem(food));
        }
        ITEMS.register(modEventBus);
        modEventBus.addListener(this::onBuildCreativeModeTabContents);
    }

    private void onBuildCreativeModeTabContents(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.FOOD_AND_DRINKS) {
            // Right after the cooked porkchop, or at the end if another mod removed that
            ItemStack previous = new ItemStack(Items.COOKED_PORKCHOP);
            for (RegistryObject<Item> item : ITEMS.getEntries()) {
                ItemStack stack = new ItemStack(item.get());
                event.getEntries().putAfter(previous, stack, CreativeModeTab.TabVisibility.PARENT_AND_SEARCH_TABS);
                previous = stack;
            }
        }
    }
}
