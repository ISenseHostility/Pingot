package tech.jarno.pingot.fabric;

import net.fabricmc.fabric.api.creativetab.v1.CreativeModeTabEvents;
import net.minecraft.world.item.CreativeModeTabs;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.Items;

final class FabricCreativeTab {

    private FabricCreativeTab() {
    }

    /** Puts the items right after the cooked porkchop, or at the end if another mod removed that. */
    static void addToFoodAndDrinks(Item... items) {
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.FOOD_AND_DRINKS).register(output -> output.insertAfter(Items.COOKED_PORKCHOP, items));
    }
}
