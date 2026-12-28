package tech.jarno.pingot.neoforge;

import net.minecraft.core.registries.Registries;
import net.minecraft.world.item.CreativeModeTab;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.common.Mod;
import net.neoforged.neoforge.event.BuildCreativeModeTabContentsEvent;
import net.neoforged.neoforge.registries.DeferredHolder;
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
            // Right after the cooked porkchop, or at the end if another mod removed that
            ItemStack previous = new ItemStack(Items.COOKED_PORKCHOP);
            boolean found = event.getParentEntries().contains(previous) && event.getSearchEntries().contains(previous);
            for (DeferredHolder<Item, ? extends Item> item : ITEMS.getEntries()) {
                ItemStack stack = new ItemStack(item.get());
                if (found) {
                    event.insertAfter(previous, stack, CreativeModeTab.TabVisibility.PARENT_AND_SEARCH_TABS);
                } else {
                    event.accept(stack);
                }
                previous = stack;
            }
        }
    }
}
