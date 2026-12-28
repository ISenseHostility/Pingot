package tech.jarno.pingot.fabric;

import net.fabricmc.fabric.api.itemgroup.v1.ItemGroupEvents;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Items;

final class FabricCreativeTab {

    private FabricCreativeTab() {
    }

    /** Puts the items right after the cooked porkchop, or at the end if another mod removed that. */
    static void addToFoodAndDrinks(Item... items) {
        ItemGroupEvents.modifyEntriesEvent(CreativeModeTabs.FOOD_AND_DRINKS).register(entries -> entries.addAfter(Items.COOKED_PORKCHOP, items));
    }
}
